import type { Agendamento } from "@/types/database";
import { formatTime, getManausDateString } from "@/lib/utils";

/** Faixa de horas exibida no calendário (a linha de `fim` também aparece). */
export interface FaixaExibicao {
  inicio: number; // 0–22
  fim: number; // 1–23
}

export const FAIXA_PADRAO: FaixaExibicao = { inicio: 7, fim: 22 };

/** Valida uma faixa vinda de fora (metadados da conta); inválida = padrão. */
export function normalizarFaixa(valor: unknown): FaixaExibicao {
  const v = valor as Partial<FaixaExibicao> | null | undefined;
  const inicio = v?.inicio;
  const fim = v?.fim;
  if (
    typeof inicio !== "number" || typeof fim !== "number" ||
    !Number.isInteger(inicio) || !Number.isInteger(fim) ||
    inicio < 0 || fim > 23 || inicio >= fim
  ) {
    return FAIXA_PADRAO;
  }
  return { inicio, fim };
}

/** Horas da grade semanal; estende a faixa para nunca esconder um agendamento. */
export function horasDaGrade(faixa: FaixaExibicao, horasComAgendamento: number[]): number[] {
  const inicio = Math.min(faixa.inicio, ...horasComAgendamento);
  const fim = Math.max(faixa.fim, ...horasComAgendamento);
  return Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i);
}

export type EstadoHorario = "livre" | "reservado" | "indisponivel" | "passado" | "indefinido";

export type FiltroHorario = "todos" | "livres" | "reservados" | "indisponiveis";

export interface LinhaDia {
  horario: string; // "HH:mm"
  estado: EstadoHorario;
  /** Agendamentos (de qualquer status) que começam nesta linha. */
  comecam: Agendamento[];
  /** Agendamentos ativos que começaram antes e ainda ocupam esta linha. */
  continuam: Agendamento[];
}

const STATUS_QUE_LIBERAM = ["Cancelado", "Não Compareceu"];

export function ocupaHorario(ag: Agendamento): boolean {
  return !STATUS_QUE_LIBERAM.includes(ag.status);
}

export function horaParaMinutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return (h % 24) * 60 + m;
}

export function minutosParaHora(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function duracaoAgendamento(ag: Agendamento): number {
  return ag.servicos?.duracao_minutos ?? 30;
}

/** Quanto do expediente já está reservado, de 0 a 1. */
export function ocupacaoDoDia(
  data: string,
  agendamentos: Agendamento[],
  dias?: { dia_semana: number; ativo: boolean; inicio: string; fim: string }[]
): number {
  const dia = dias?.find((d) => d.dia_semana === new Date(`${data}T12:00:00`).getDay());
  if (dia && !dia.ativo) return 0;
  const total = horaParaMinutos(dia?.fim ?? "22:30") - horaParaMinutos(dia?.inicio ?? "07:00");
  if (total <= 0) return 0;
  const reservado = agendamentos
    .filter((ag) => ocupaHorario(ag) && getManausDateString(ag.data_hora) === data)
    .reduce((soma, ag) => soma + duracaoAgendamento(ag), 0);
  return Math.min(1, reservado / total);
}

interface MontarLinhasParams {
  data: string; // "yyyy-MM-dd" em Manaus
  agora: Date;
  faixa: FaixaExibicao;
  intervaloMin: number;
  /** Início do expediente do dia, em minutos: alinha a grade aos horários ofertados. */
  ancoraMin: number;
  /** Horários livres informados pelo servidor; null = não foi possível carregar. */
  livres: string[] | null;
  agendamentos: Agendamento[];
}

/**
 * Monta as linhas de um dia. Quem decide se um horário está livre é o servidor
 * (mesma RPC usada pela cliente); aqui só cruzamos com os agendamentos.
 */
export function montarLinhasDia({
  data, agora, faixa, intervaloMin, ancoraMin, livres, agendamentos,
}: MontarLinhasParams): LinhaDia[] {
  const doDia = agendamentos
    .filter((ag) => getManausDateString(ag.data_hora) === data)
    .map((ag) => {
      const inicio = horaParaMinutos(formatTime(ag.data_hora));
      return { ag, inicio, fim: inicio + duracaoAgendamento(ag) };
    })
    .sort((a, b) => a.inicio - b.inicio);

  const resto = ancoraMin % intervaloMin;
  let primeiro = Math.ceil((faixa.inicio * 60 - resto) / intervaloMin) * intervaloMin + resto;
  let limite = (faixa.fim + 1) * 60; // exclusivo
  // Agendamento fora da faixa escolhida nunca some: a grade é estendida.
  for (const { inicio } of doDia) {
    while (inicio < primeiro) primeiro -= intervaloMin;
    limite = Math.max(limite, inicio + 1);
  }

  const setLivres = new Set(livres ?? []);
  const hoje = getManausDateString(agora);
  const agoraMin = horaParaMinutos(formatTime(agora));

  const linhas: LinhaDia[] = [];
  for (let t = primeiro; t < limite; t += intervaloMin) {
    const fimLinha = t + intervaloMin;
    const horario = minutosParaHora(Math.max(t, 0));
    const reservado = doDia.some((x) => ocupaHorario(x.ag) && x.inicio < fimLinha && x.fim > t);
    const passou = data < hoje || (data === hoje && t <= agoraMin);

    linhas.push({
      horario,
      estado: reservado
        ? "reservado"
        : passou
          ? "passado"
          : livres === null
            ? "indefinido"
            : setLivres.has(horario)
              ? "livre"
              : "indisponivel",
      comecam: doDia.filter((x) => x.inicio >= t && x.inicio < fimLinha).map((x) => x.ag),
      continuam: doDia
        .filter((x) => ocupaHorario(x.ag) && x.inicio < t && x.fim > t)
        .map((x) => x.ag),
    });
  }
  return linhas;
}

export function filtrarLinhas(linhas: LinhaDia[], filtro: FiltroHorario): LinhaDia[] {
  switch (filtro) {
    case "livres":
      return linhas.filter((l) => l.estado === "livre");
    case "reservados":
      return linhas.filter((l) => l.estado === "reservado");
    case "indisponiveis":
      return linhas.filter((l) => l.estado === "indisponivel" || l.estado === "passado");
    default:
      return linhas;
  }
}
