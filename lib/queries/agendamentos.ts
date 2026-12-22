import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { ultimosMeses } from "@/lib/meses";
import { getManausDateString } from "@/lib/utils";
import type {
  Agendamento,
  ConflitoAgenda,
  ListaEsperaProfissional,
  DashboardMetrics,
  FaturamentoMensal,
  PagamentoPorMetodo,
} from "@/types/database";

/**
 * As políticas do banco também deixam ler horários que a pessoa marcou como
 * cliente de outro profissional. A agenda e o painel só contam os próprios.
 */
async function idDoProfissional(supabase: ReturnType<typeof createClient>): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Não autenticado");
  return data.session.user.id;
}

const STATUS_EXCLUIDOS = ["Cancelado", "Não Compareceu"];

export async function getAgendamentos(): Promise<Agendamento[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("agendamentos")
    .select(
      `
      *,
      clientes ( id, nome, whatsapp ),
      servicos ( id, nome, categoria, preco_base, duracao_minutos )
    `
    )
    .eq("user_id", await idDoProfissional(supabase))
    .order("data_hora", { ascending: false });

  if (error) throw error;
  return (data as Agendamento[]) ?? [];
}

export async function createAgendamento(
  payload: Omit<Agendamento, "id" | "user_id" | "criado_em" | "atualizado_em" | "clientes" | "servicos">
): Promise<Agendamento> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("agendamentos")
    .insert({ ...payload, user_id: user!.id })
    .select(`*, clientes(id,nome,whatsapp), servicos(id,nome,categoria,preco_base,duracao_minutos)`)
    .single();

  if (error) throw error;
  return data as Agendamento;
}

export async function updateAgendamento(
  id: string,
  payload: Partial<Omit<Agendamento, "id" | "user_id" | "criado_em" | "atualizado_em" | "clientes" | "servicos">>
): Promise<Agendamento> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("agendamentos")
    .update(payload)
    .eq("id", id)
    .select(`*, clientes(id,nome,whatsapp), servicos(id,nome,categoria,preco_base,duracao_minutos)`)
    .single();

  if (error) throw error;
  return data as Agendamento;
}

export async function deleteAgendamento(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("agendamentos").delete().eq("id", id);
  if (error) throw error;
}

// ============================================================
// Dashboard queries (RN02 — exclui Cancelado e Não Compareceu)
// ============================================================
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const supabase = createClient();

  const userId = await idDoProfissional(supabase);

  const [concluidos, pendentes] = await Promise.all([
    supabase
      .from("agendamentos")
      .select("valor_final")
      .eq("user_id", userId)
      .eq("status", "Concluído"),
    supabase
      .from("agendamentos")
      .select("valor_final, status")
      .eq("user_id", userId)
      .in("status", ["Agendado", "Confirmado"]),
  ]);

  if (concluidos.error) throw concluidos.error;
  if (pendentes.error) throw pendentes.error;

  const faturamentoRealizado = (concluidos.data ?? []).reduce(
    (acc, a) => acc + (a.valor_final ?? 0),
    0
  );
  const faturamentoPrevisto = (pendentes.data ?? []).reduce(
    (acc, a) => acc + (a.valor_final ?? 0),
    0
  );
  const atendimentosConcluidos = concluidos.data?.length ?? 0;
  const agendamentosPendentes = pendentes.data?.length ?? 0;

  return {
    faturamentoRealizado,
    faturamentoPrevisto,
    atendimentosConcluidos,
    agendamentosPendentes,
  };
}

export async function getFaturamentoMensal(): Promise<FaturamentoMensal[]> {
  const supabase = createClient();
  const meses = ultimosMeses(getManausDateString(new Date()), 6);

  const { data, error } = await supabase
    .from("agendamentos")
    .select("data_hora, valor_final, status")
    .eq("user_id", await idDoProfissional(supabase))
    .eq("status", "Concluído")
    .gte("data_hora", `${meses[0]}-01T00:00:00-04:00`);

  if (error) throw error;

  // Group by month
  const byMonth: Record<string, number> = {};
  (data ?? []).forEach((a) => {
    const key = getManausDateString(a.data_hora).slice(0, 7); // "YYYY-MM"
    byMonth[key] = (byMonth[key] ?? 0) + (a.valor_final ?? 0);
  });

  return meses.map((key) => ({
    mes: new Date(`${key}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }),
    valor: byMonth[key] ?? 0,
  }));
}

export async function getPagamentoPorMetodo(): Promise<PagamentoPorMetodo[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("agendamentos")
    .select("forma_pagamento, valor_final")
    .eq("user_id", await idDoProfissional(supabase))
    .eq("status", "Concluído")
    .not("forma_pagamento", "is", null);

  if (error) throw error;

  const byMethod: Record<string, { valor: number; count: number }> = {};
  (data ?? []).forEach((a) => {
    const m = a.forma_pagamento as string;
    if (!byMethod[m]) byMethod[m] = { valor: 0, count: 0 };
    byMethod[m].valor += a.valor_final ?? 0;
    byMethod[m].count += 1;
  });

  return Object.entries(byMethod).map(([metodo, { valor, count }]) => ({
    metodo: metodo as PagamentoPorMetodo["metodo"],
    valor,
    count,
  }));
}

// ============================================================
// Agenda: conflitos, horário liberado e lista de espera
// ============================================================

/** Conflitos do horário na agenda do profissional logado (agendamentos, bloqueios, expediente). */
export async function getConflitosAgenda(
  dataHoraIso: string,
  duracaoMinutos: number,
  ignorarAgendamentoId?: string | null
): Promise<ConflitoAgenda[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("conflitos_agenda", {
    p_data_hora: dataHoraIso,
    p_duracao_minutos: duracaoMinutos,
    p_ignorar_agendamento: ignorarAgendamentoId ?? null,
  });
  if (error) throw error;
  return (data as ConflitoAgenda[]) ?? [];
}

/**
 * Marca "vaga aberta" na lista de espera do dia liberado e, se houver alguém
 * esperando, avisa a profissional para chamar no WhatsApp. Não bloqueia a tela.
 */
export function avisarHorarioLiberado(dataHoraIso: string | null | undefined): void {
  if (!dataHoraIso) return;
  fetch("/api/agenda/horario-liberado", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: getManausDateString(dataHoraIso) }),
    keepalive: true,
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => {
      const vagas = Number(json?.vagas ?? 0);
      if (vagas > 0) {
        toast.info(
          vagas === 1
            ? "1 cliente da lista de espera pode ocupar esse horário. Veja em Agendamentos e chame no WhatsApp."
            : `${vagas} clientes da lista de espera podem ocupar esse horário. Veja em Agendamentos e chame no WhatsApp.`,
          { duration: 8000 }
        );
      }
    })
    .catch((err) => console.warn("[lista de espera]", err));
}

export async function getListaEsperaProfissional(): Promise<ListaEsperaProfissional[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("lista_espera_do_profissional");
  if (error) throw error;
  return (data as ListaEsperaProfissional[]) ?? [];
}

export async function removerDaListaEspera(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("lista_espera").delete().eq("id", id);
  if (error) throw error;
}
