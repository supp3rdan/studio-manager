"use client";

import { useEffect, useMemo, useState } from "react";
import {
  format,
  startOfWeek,
  addDays,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { getConfigExpediente, type ConfigExpediente } from "@/lib/queries/expediente";
import { AgendaDoDia } from "@/components/agendamentos/agenda-do-dia";
import { FAIXA_PADRAO, horasDaGrade, ocupacaoDoDia, type FaixaExibicao } from "@/lib/agenda-dia";
import { getFaixaExibicao, salvarFaixaExibicao } from "@/lib/queries/preferencias-agenda";
import { getStatusColor, cn, getManausDateString, getManausHour, formatTime } from "@/lib/utils";
import type { Agendamento } from "@/types/database";

const rotuloHora = (h: number) => `${String(h).padStart(2, "0")}:00`;
const sequencia = (de: number, ate: number) =>
  Array.from({ length: ate - de + 1 }, (_, i) => de + i);

interface CalendarioSemanalProps {
  /** Agendamentos já filtrados por status (os que aparecem na tela). */
  agendamentos: Agendamento[];
  /** Todos os agendamentos, para saber o que está reservado no dia. */
  todosAgendamentos: Agendamento[];
  profissionalId: string | null;
  onClickAgendamento?: (ag: Agendamento) => void;
}

export function CalendarioSemanal({
  agendamentos,
  todosAgendamentos,
  profissionalId,
  onClickAgendamento,
}: CalendarioSemanalProps) {
  const hojeKey = getManausDateString(new Date());
  const [diaBase, setDiaBase] = useState(() => new Date(`${hojeKey}T12:00:00`));
  const [modo, setModo] = useState<"semana" | "dia">("semana");
  const [faixa, setFaixa] = useState<FaixaExibicao>(FAIXA_PADRAO);

  useEffect(() => {
    getFaixaExibicao().then(setFaixa).catch(() => {}); // sem preferência: 07h às 22h
  }, []);

  const [expediente, setExpediente] = useState<ConfigExpediente | null>(null);
  useEffect(() => {
    getConfigExpediente().then(setExpediente).catch(() => {}); // só alimenta os frascos
  }, []);

  const alterarFaixa = async (nova: FaixaExibicao) => {
    const anterior = faixa;
    setFaixa(nova);
    try {
      await salvarFaixaExibicao(nova);
    } catch {
      setFaixa(anterior);
      toast.error("Não foi possível salvar o horário de exibição");
    }
  };

  const abrirDia = (dia: Date) => {
    setDiaBase(dia);
    setModo("dia");
  };
  const navegar = (sentido: 1 | -1) =>
    setDiaBase((d) => addDays(d, sentido * (modo === "semana" ? 7 : 1)));

  const inicioSemana = startOfWeek(diaBase, { weekStartsOn: 1 }); // segunda-feira
  const dias = Array.from({ length: 7 }, (_, i) => addDays(inicioSemana, i));

  // Mapeia agendamentos por dia e hora no fuso de Manaus
  const agendamentosPorDia = useMemo(() => {
    const map: Record<string, Agendamento[]> = {};
    agendamentos.forEach((ag) => {
      const dataKey = getManausDateString(ag.data_hora);
      if (!map[dataKey]) map[dataKey] = [];
      map[dataKey].push(ag);
    });
    return map;
  }, [agendamentos]);

  const getAgendamentosNaDia = (dia: Date) => {
    const key = format(dia, "yyyy-MM-dd");
    return agendamentosPorDia[key] ?? [];
  };

  const idsVisiveis = useMemo(() => new Set(agendamentos.map((a) => a.id)), [agendamentos]);

  const horasOcupadas = dias.flatMap((dia) =>
    getAgendamentosNaDia(dia).map((ag) => getManausHour(ag.data_hora))
  );
  const horas = horasDaGrade(faixa, horasOcupadas);
  const gradeEstendida = horas.length > faixa.fim - faixa.inicio + 1;

  const getHoraAgendamento = (ag: Agendamento) => {
    return getManausHour(ag.data_hora);
  };

  return (
    <div className="space-y-3">
      {/* Semana/Dia + faixa de horas exibida */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-surface border border-border">
          {(["semana", "dia"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={modo === m}
              onClick={() => setModo(m)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                modo === m
                  ? "bg-gold text-gold-contraste"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {m === "semana" ? "Semana" : "Dia"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Exibir das</span>
          <Select
            value={String(faixa.inicio)}
            onValueChange={(v) => {
              const inicio = Number(v);
              alterarFaixa({ inicio, fim: Math.max(faixa.fim, inicio + 1) });
            }}
          >
            <SelectTrigger className="h-9 w-[84px]" aria-label="Exibir a partir das">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sequencia(0, 22).map((h) => (
                <SelectItem key={h} value={String(h)}>{rotuloHora(h)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span>às</span>
          <Select
            value={String(faixa.fim)}
            onValueChange={(v) => alterarFaixa({ inicio: faixa.inicio, fim: Number(v) })}
          >
            <SelectTrigger className="h-9 w-[84px]" aria-label="Exibir até as">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sequencia(faixa.inicio + 1, 23).map((h) => (
                <SelectItem key={h} value={String(h)}>{rotuloHora(h)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Navegação */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label={modo === "semana" ? "Semana anterior" : "Dia anterior"}
          onClick={() => navegar(-1)}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-sm font-semibold text-foreground">
          {modo === "semana" ? (
            <>
              {format(inicioSemana, "d 'de' MMMM", { locale: ptBR })}
              {" — "}
              {format(addDays(inicioSemana, 6), "d 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </>
          ) : (
            format(diaBase, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })
          )}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label={modo === "semana" ? "Próxima semana" : "Próximo dia"}
          onClick={() => navegar(1)}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {modo === "dia" && (
        <>
          <div className="grid grid-cols-7 gap-1">
            {dias.map((dia) => {
              const key = format(dia, "yyyy-MM-dd");
              const selecionado = key === format(diaBase, "yyyy-MM-dd");
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selecionado}
                  aria-label={format(dia, "EEEE, d 'de' MMMM", { locale: ptBR })}
                  onClick={() => setDiaBase(dia)}
                  className={cn(
                    "rounded-lg border py-1.5 text-center transition-colors",
                    "esmalte:rounded-[50%_50%_14px_14px/38%_38%_14px_14px] esmalte:pt-3 serum:flex serum:flex-col serum:items-center serum:bg-transparent serum:border-transparent serum:text-foreground",
                    selecionado
                      ? "bg-gold border-gold text-gold-contraste"
                      : "border-border bg-surface hover:border-gold/40",
                    !selecionado && key === hojeKey && "text-gold"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="frasco hidden serum:block w-7 h-11 text-[40px]"
                    style={{
                      "--nivel": ocupacaoDoDia(key, todosAgendamentos, expediente?.dias),
                      "--liquido": selecionado ? "#F4A68C" : "#B9CBEA",
                    } as React.CSSProperties}
                  />
                  <span className="block text-[10px] uppercase novo:text-xs novo:normal-case serum:mt-1">
                    {format(dia, "EEEEEE", { locale: ptBR })}
                  </span>
                  <span
                    className={cn(
                      "block text-base font-bold leading-tight",
                      selecionado && "serum:underline serum:decoration-2 serum:underline-offset-4"
                    )}
                  >
                    {format(dia, "d")}
                  </span>
                </button>
              );
            })}
          </div>
          <AgendaDoDia
            data={format(diaBase, "yyyy-MM-dd")}
            profissionalId={profissionalId}
            faixa={faixa}
            todosAgendamentos={todosAgendamentos}
            idsVisiveis={idsVisiveis}
            onClickAgendamento={onClickAgendamento}
          />
        </>
      )}

      {modo === "semana" && (
        <>
      {/* Grid */}
      <div className="rounded-xl border border-border bg-surface overflow-x-auto">
        <div className="min-w-[700px]">
          {/* Cabeçalho com dias */}
          <div className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-border">
            {/* coluna de horas: fixa ao rolar para o lado */}
            <div className="sticky left-0 z-10 bg-surface p-2" />
            {dias.map((dia) => {
              const isHoje = format(dia, "yyyy-MM-dd") === hojeKey;
              const ags = getAgendamentosNaDia(dia);
              return (
                <button
                  key={dia.toISOString()}
                  type="button"
                  aria-label={`Ver horários de ${format(dia, "EEEE, d 'de' MMMM", { locale: ptBR })}`}
                  onClick={() => abrirDia(dia)}
                  className={cn(
                    "p-2 text-center border-l border-border transition-colors hover:bg-realce/5",
                    isHoje && "bg-gold/5"
                  )}
                >
                  <p
                    className={cn(
                      "text-[11px] font-semibold uppercase",
                      isHoje ? "text-gold" : "text-muted-foreground"
                    )}
                  >
                    {format(dia, "EEE", { locale: ptBR })}
                  </p>
                  <p
                    className={cn(
                      "text-lg font-bold leading-tight",
                      isHoje ? "text-gold" : "text-foreground"
                    )}
                  >
                    {format(dia, "d")}
                  </p>
                  {ags.length > 0 && (
                    <span className="text-[9px] text-muted-foreground">
                      {ags.length} ag.
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Linhas de horas */}
          {horas.map((hora) => (
            <div
              key={hora}
              className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-border/40 min-h-[52px]"
            >
              {/* Label da hora */}
              <div className="sticky left-0 z-10 bg-surface p-2 text-right pr-3 pt-1.5">
                <span className="text-[11px] text-muted-foreground font-mono">
                  {String(hora).padStart(2, "0")}:00
                </span>
              </div>

              {/* Células por dia */}
              {dias.map((dia) => {
                const isHoje = format(dia, "yyyy-MM-dd") === hojeKey;
                const ags = getAgendamentosNaDia(dia).filter(
                  (ag) => getHoraAgendamento(ag) === hora
                );

                return (
                  <div
                    key={dia.toISOString()}
                    onClick={() => abrirDia(dia)}
                    className={cn(
                      "border-l border-border/40 p-1 space-y-0.5 cursor-pointer",
                      isHoje && "bg-gold/3"
                    )}
                  >
                    {ags.map((ag) => (
                      <button
                        key={ag.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onClickAgendamento?.(ag);
                        }}
                        className={cn(
                          "w-full text-left rounded-md px-1.5 py-1 text-[10px] font-medium leading-tight",
                          "border transition-opacity hover:opacity-80 focus:outline-none",
                          getStatusColor(ag.status)
                        )}
                      >
                        <span className="block font-semibold truncate">
                          {formatTime(ag.data_hora)}
                          {" "}
                          {ag.clientes?.nome?.split(" ")[0] || "—"}
                        </span>
                        <span className="block opacity-80 truncate">
                          {ag.servicos?.nome || "—"}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {gradeEstendida && (
        <p className="text-xs text-muted-foreground">
          Há agendamento fora da faixa escolhida nesta semana, então a grade mostra horas a mais.
        </p>
      )}

      {/* Legenda */}
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
        <span className="flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5 text-gold" />
          Toque em um dia para ver os horários dele, ou em um agendamento para editar
        </span>
      </div>
        </>
      )}
    </div>
  );
}
