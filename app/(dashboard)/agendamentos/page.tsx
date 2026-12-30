"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Plus, Pencil, Trash2, CalendarDays, Filter, ChevronDown,
  FileDown, Loader2, List, CalendarRange, RefreshCw, Phone, BellRing, Hourglass, X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AgendamentoForm } from "@/components/agendamentos/agendamento-form";
import { ReagendamentoModal } from "@/components/agendamentos/reagendamento-modal";
import { CalendarioSemanal } from "@/components/agendamentos/calendario-semanal";
import {
  getAgendamentos, deleteAgendamento, updateAgendamento, avisarHorarioLiberado,
  getListaEsperaProfissional, removerDaListaEspera,
} from "@/lib/queries/agendamentos";
import { baixarRelatorio } from "@/lib/pdf-report";
import { ehTema } from "@/lib/temas";
import { createClient } from "@/lib/supabase/client";
import {
  formatCurrency, formatDateTime, formatDate, getStatusColor, getWhatsAppUrl, cn,
} from "@/lib/utils";
import { rotuloLocal } from "@/lib/profissoes";
import { usePerfil } from "@/lib/use-perfil";
import type { Agendamento, ListaEsperaProfissional, StatusAgendamento } from "@/types/database";
import { AvisoDemora, Esqueleto } from "@/components/ui/esqueleto";
import { useOcupado } from "@/lib/use-ocupado";
import { otimista } from "@/lib/otimista";

const ALL_STATUSES: StatusAgendamento[] = [
  "Agendado", "Confirmado", "Concluído", "Cancelado", "Não Compareceu",
];

const FILTRO_AGUARDANDO = "aguardando_confirmacao";

const STATUS_OPTIONS = [
  { value: "all", label: "Todos os status" },
  { value: FILTRO_AGUARDANDO, label: "⏳ Aguardando confirmação" },
  ...ALL_STATUSES.map((s) => ({ value: s, label: s })),
];

const STATUS_ATIVOS: StatusAgendamento[] = ["Agendado", "Confirmado"];

/** Agendado (ainda não confirmado) nas próximas 48 horas. */
function aguardandoConfirmacao(ag: Agendamento): boolean {
  if (ag.status !== "Agendado") return false;
  const diff = new Date(ag.data_hora).getTime() - Date.now();
  return diff > 0 && diff <= 48 * 60 * 60 * 1000;
}

/**
 * Abre o WhatsApp da cliente com mensagem pronta e o link de confirmação
 * (/a/[token]): ela confirma com um clique e o status vira "Confirmado".
 */
function pedirConfirmacaoWhatsApp(ag: Agendamento, onMudar: (patch: Partial<Agendamento>) => void) {
  const base = getWhatsAppUrl(ag.clientes?.whatsapp);
  if (!base) return;
  const nome = (ag.clientes?.nome ?? "").split(" ")[0];
  const link = ag.token_publico ? `${window.location.origin}/a/${ag.token_publico}` : null;
  const texto =
    `Oi${nome ? `, ${nome}` : ""}! Tudo bem? 💛 Passando para confirmar seu horário de ` +
    `${ag.servicos?.nome ?? "atendimento"} em ${formatDateTime(ag.data_hora)}.` +
    (link ? `\n\nConfirme por aqui (é só um clique): ${link}` : " Posso confirmar?");
  window.open(`${base}?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
  // Registra que a confirmação foi pedida (reaproveita lembrete_enviado_em)
  const lembrete_enviado_em = new Date().toISOString();
  void otimista({
    aplicar: () => onMudar({ lembrete_enviado_em }),
    desfazer: () => onMudar({ lembrete_enviado_em: ag.lembrete_enviado_em }),
    salvar: () => updateAgendamento(ag.id, { lembrete_enviado_em }),
    erro: "Não foi possível registrar o pedido de confirmação",
  });
}

function pedirWhatsAppListaEspera(e: ListaEsperaProfissional, codigo: string | null) {
  const base = getWhatsAppUrl(e.cliente_whatsapp);
  if (!base) return;
  const nome = e.cliente_nome.split(" ")[0];
  const link = codigo ? `${window.location.origin}/p/${codigo}` : null;
  const texto =
    `Oi, ${nome}! 💛 Abriu horário para ${e.servico_nome} no dia ${formatDate(e.data + "T12:00:00-04:00")}.` +
    (link ? ` Garanta o seu por aqui: ${link}` : " Quer que eu reserve para você?");
  window.open(`${base}?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
}

type ViewMode = "lista" | "calendario";

// ── Inline status selector per row ──────────────────────────────────────────
function StatusSelector({
  agendamento,
  onMudar,
}: {
  agendamento: Agendamento;
  onMudar: (patch: Partial<Agendamento>) => void;
}) {
  const [open, setOpen] = useState(false);
  const { ocupado, executar } = useOcupado();
  const salvando = ocupado(agendamento.id);

  const handleSelect = (status: StatusAgendamento) => {
    setOpen(false);
    const anterior = agendamento.status;
    if (status === anterior) return;
    void executar(agendamento.id, () =>
      otimista({
        aplicar: () => onMudar({ status }),
        desfazer: () => onMudar({ status: anterior }),
        salvar: () => updateAgendamento(agendamento.id, { status }),
        aoConfirmar: () => {
          // A lista de espera só é avisada depois que o servidor confirma
          if (STATUS_ATIVOS.includes(anterior) && !STATUS_ATIVOS.includes(status)) {
            avisarHorarioLiberado(agendamento.data_hora);
          }
          toast.success(`Status alterado para "${status}"`);
        },
        erro: "Não foi possível alterar o status",
      })
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          disabled={salvando}
          aria-busy={salvando}
          className={cn(
            "inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border transition-opacity",
            "hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-gold/30",
            getStatusColor(agendamento.status)
          )}
        >
          {agendamento.status}
          <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="p-1.5 w-48">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wide px-2 pb-1">
          Alterar status
        </p>
        {ALL_STATUSES.map((s) => {
          const isActive = s === agendamento.status;
          return (
            <button
              key={s}
              onClick={() => handleSelect(s)}
              className={cn(
                "w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-left transition-colors",
                isActive ? "bg-realce/5 cursor-default" : "text-muted-foreground hover:text-foreground hover:bg-realce/5"
              )}
            >
              <span
                className={cn(
                  "w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors",
                  isActive ? "border-gold" : "border-border"
                )}
              >
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-gold" />}
              </span>
              <span className={cn("px-1.5 py-0.5 rounded-full border text-[10px]", getStatusColor(s))}>
                {s}
              </span>
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
export default function AgendamentosPage() {
  const perfil = usePerfil();
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [etapaPDF, setEtapaPDF] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAgendamento, setEditingAgendamento] = useState<Agendamento | null>(null);
  const [reagendamentoOpen, setReagendamentoOpen] = useState(false);
  const [reagendamentoTarget, setReagendamentoTarget] = useState<Agendamento | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("lista");
  const [profissionalId, setProfissionalId] = useState<string | null>(null);
  const [listaEspera, setListaEspera] = useState<ListaEsperaProfissional[]>([]);
  const [codigoProfissional, setCodigoProfissional] = useState<string | null>(null);

  const { ocupado, executar } = useOcupado();
  const mudar = (id: string, patch: Partial<Agendamento>) =>
    setAgendamentos((lista) => lista.map((a) => (a.id === id ? { ...a, ...patch } : a)));

  const load = useCallback(async () => {
    getListaEsperaProfissional().then(setListaEspera).catch(() => setListaEspera([]));
    try {
      const data = await getAgendamentos();
      setAgendamentos(data);
    } catch {
      toast.error("Erro ao carregar agendamentos");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Pega o user_id do profissional para o reagendamento
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      setProfissionalId(user.id);
      supabase
        .from("perfis")
        .select("codigo_profissional")
        .eq("id", user.id)
        .maybeSingle()
        .then(({ data }) => setCodigoProfissional(data?.codigo_profissional ?? null));
    });
  }, [load]);

  const filtered = agendamentos.filter((a) =>
    statusFilter === "all"
      ? true
      : statusFilter === FILTRO_AGUARDANDO
        ? aguardandoConfirmacao(a)
        : a.status === statusFilter
  );
  if (statusFilter === FILTRO_AGUARDANDO) {
    filtered.sort((a, b) => a.data_hora.localeCompare(b.data_hora));
  }
  const qtdAguardando = agendamentos.filter(aguardandoConfirmacao).length;

  const handleRemoverEspera = async (id: string) => {
    try {
      await removerDaListaEspera(id);
      setListaEspera((prev) => prev.filter((e) => e.id !== id));
    } catch {
      toast.error("Erro ao remover da lista de espera");
    }
  };

  const handleDelete = async (id: string) => {
    const alvo = agendamentos.find((a) => a.id === id);
    try {
      await deleteAgendamento(id);
      if (alvo && STATUS_ATIVOS.includes(alvo.status)) avisarHorarioLiberado(alvo.data_hora);
      setAgendamentos((lista) => lista.filter((a) => a.id !== id));
      toast.success("Agendamento removido");
    } catch {
      toast.error("Erro ao remover agendamento");
    }
  };

  const handleGeneratePDF = async () => {
    if (filtered.length === 0) { toast.error("Nenhum agendamento para exportar."); return; }
    setEtapaPDF("Preparando...");
    try {
      const tema = document.documentElement.dataset.tema;
      const negocio = perfil?.nome_studio?.trim();
      await baixarRelatorio({
        agendamentos: filtered,
        titulo: negocio || perfil?.nome || "Relatório",
        profissional: negocio ? perfil?.nome : null,
        profissao: perfil?.profissao,
        filtro:
          statusFilter === "all"
            ? null
            : statusFilter === FILTRO_AGUARDANDO
              ? "Aguardando confirmação"
              : statusFilter,
        tema: ehTema(tema) ? tema : undefined,
      }, setEtapaPDF);
      toast.success("Relatório gerado e baixado com sucesso!");
    } catch (err: any) {
      toast.error("Erro ao gerar relatório", { description: err?.message });
    } finally {
      setEtapaPDF(null);
    }
  };

  const handleOpenReagendamento = (ag: Agendamento) => {
    setReagendamentoTarget(ag);
    setReagendamentoOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Agendamentos</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isLoading
              ? "Carregando..."
              : `${agendamentos.length} agendamento${agendamentos.length !== 1 ? "s" : ""} no total`}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={handleGeneratePDF}
            disabled={!!etapaPDF || isLoading}
            className="w-full sm:w-auto"
          >
            {etapaPDF ? (
              <><Loader2 className="w-4 h-4 animate-spin" /><span role="status">{etapaPDF}</span></>
            ) : (
              <><FileDown className="w-4 h-4" />Gerar relatório</>
            )}
          </Button>
          <Button onClick={() => setFormOpen(true)} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" />
            Novo Agendamento
          </Button>
        </div>
      </div>

      {/* Aguardando confirmação */}
      {qtdAguardando > 0 && statusFilter !== FILTRO_AGUARDANDO && (
        <button
          onClick={() => setStatusFilter(FILTRO_AGUARDANDO)}
          className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-blue-400/10 border border-blue-400/25 text-left text-sm hover:bg-blue-400/15 transition-colors"
        >
          <Hourglass className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="text-muted-foreground">
            <strong className="text-foreground">{qtdAguardando}</strong>{" "}
            {qtdAguardando === 1 ? "cliente ainda não confirmou" : "clientes ainda não confirmaram"} o horário das próximas 48h.{" "}
            <span className="text-blue-400 font-medium">Ver e chamar no WhatsApp →</span>
          </span>
        </button>
      )}

      {/* Lista de espera */}
      {listaEspera.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
          <p className="text-sm font-medium text-foreground">
            Lista de espera <span className="text-muted-foreground font-normal">({listaEspera.length})</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Quando um horário desses dias é liberado, a cliente aparece como <strong className="text-emerald-400">vaga aberta</strong>: chame no WhatsApp com o link de agendamento.
          </p>
          <div className="divide-y divide-border">
            {listaEspera.map((e) => {
              const whats = getWhatsAppUrl(e.cliente_whatsapp);
              return (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <span className="font-medium text-foreground">{e.cliente_nome}</span>
                    <span className="text-muted-foreground"> · {e.servico_nome} · {formatDate(e.data + "T12:00:00-04:00")}</span>
                    {e.status === "notificado" && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full border border-emerald-400/30 text-emerald-400">
                        vaga aberta
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {whats && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-emerald-400"
                        title="Chamar no WhatsApp com link de agendamento"
                        onClick={() => pedirWhatsAppListaEspera(e, codigoProfissional)}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
                      title="Remover da lista"
                      disabled={ocupado(e.id)}
                      onClick={() => executar(e.id, () => handleRemoverEspera(e.id))}
                    >
                      {ocupado(e.id) ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filtros + Toggle de visualização */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {statusFilter !== "all" && (
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">{filtered.length}</strong> agendamento{filtered.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        {/* Toggle lista / calendário */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-surface border border-border">
          <button
            onClick={() => setViewMode("lista")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
              viewMode === "lista"
                ? "bg-gold text-gold-contraste"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <List className="w-3.5 h-3.5" />
            Lista
          </button>
          <button
            onClick={() => setViewMode("calendario")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
              viewMode === "calendario"
                ? "bg-gold text-gold-contraste"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            Calendário
          </button>
        </div>
      </div>

      {/* ── View: Calendário ── */}
      {viewMode === "calendario" && (
        <CalendarioSemanal
          agendamentos={filtered}
          todosAgendamentos={agendamentos}
          profissionalId={profissionalId}
          onClickAgendamento={(ag) => {
            setEditingAgendamento(ag);
            setFormOpen(true);
          }}
        />
      )}

      {/* ── View: Lista ── */}
      {viewMode === "lista" && (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data / Hora</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Serviço</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Local</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <TableCell key={j}>
                        <Esqueleto className="h-4 w-3/4" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    <CalendarDays className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Nenhum agendamento encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((ag) => (
                  <TableRow key={ag.id} aria-busy={ocupado(ag.id)} className={cn(ocupado(ag.id) && "opacity-50 pointer-events-none")}>
                    <TableCell className="font-medium text-foreground text-sm whitespace-nowrap">
                      {formatDateTime(ag.data_hora)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {ag.clientes?.nome ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {ag.servicos?.nome ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-gold">
                      {formatCurrency(ag.valor_final)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {ag.forma_pagamento ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {rotuloLocal(ag.local, perfil?.profissao)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <StatusSelector agendamento={ag} onMudar={(patch) => mudar(ag.id, patch)} />
                        {ag.status === "Agendado" && ag.lembrete_enviado_em && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"
                            title={`Confirmação pedida em ${formatDateTime(ag.lembrete_enviado_em)}`}
                          >
                            <BellRing className="w-3 h-3" /> confirmação pedida
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* WhatsApp para quem não confirmou */}
                        {aguardandoConfirmacao(ag) && getWhatsAppUrl(ag.clientes?.whatsapp) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-400/10"
                            title="Pedir confirmação no WhatsApp (com link de confirmar)"
                            onClick={() => pedirConfirmacaoWhatsApp(ag, (patch) => mudar(ag.id, patch))}
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {/* Reagendar */}
                        {!["Concluído", "Cancelado", "Não Compareceu"].includes(ag.status) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gold hover:text-gold hover:bg-gold/10"
                            title="Reagendar"
                            onClick={() => handleOpenReagendamento(ag)}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {/* Editar */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditingAgendamento(ag);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        {/* Excluir */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remover agendamento?</AlertDialogTitle>
                              <AlertDialogDescription>
                                O agendamento de{" "}
                                <strong className="text-foreground">
                                  {ag.clientes?.nome ?? "cliente desconhecido"}
                                </strong>{" "}
                                será permanentemente removido.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => executar(ag.id, () => handleDelete(ag.id))}>
                                Remover
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {isLoading && <AvisoDemora />}
        </div>
      )}

      {/* Modais */}
      <AgendamentoForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingAgendamento(null);
          load();
        }}
        agendamento={editingAgendamento}
      />

      <ReagendamentoModal
        open={reagendamentoOpen}
        onClose={() => {
          setReagendamentoOpen(false);
          setReagendamentoTarget(null);
          load();
        }}
        agendamento={reagendamentoTarget}
        profissionalId={profissionalId ?? ""}
      />
    </div>
  );
}
