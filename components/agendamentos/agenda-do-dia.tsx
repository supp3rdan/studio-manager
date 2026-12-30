"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Unha } from "@/components/tema/unha";
import { Button } from "@/components/ui/button";
import { getHorariosDisponiveis } from "@/lib/queries/indisponibilidades";
import { getConfigExpediente, type ConfigExpediente } from "@/lib/queries/expediente";
import {
  duracaoAgendamento, filtrarLinhas, horaParaMinutos, minutosParaHora, montarLinhasDia,
  type EstadoHorario, type FaixaExibicao, type FiltroHorario,
} from "@/lib/agenda-dia";
import { cn, formatTime, getStatusColor } from "@/lib/utils";
import type { Agendamento } from "@/types/database";
import { Carregando, Esqueleto } from "@/components/ui/esqueleto";

const FILTROS: { value: FiltroHorario; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "livres", label: "Livres" },
  { value: "reservados", label: "Reservados" },
  { value: "indisponiveis", label: "Indisponíveis" },
];

const TEXTO_ESTADO: Record<EstadoHorario, string> = {
  livre: "Livre",
  reservado: "Reservado",
  indisponivel: "Indisponível",
  passado: "Já passou",
  indefinido: "—",
};

const VAZIO: Record<FiltroHorario, string> = {
  todos: "Nenhum horário nesta faixa.",
  livres: "Nenhum horário livre neste dia.",
  reservados: "Nenhum horário reservado neste dia.",
  indisponiveis: "Nenhum horário indisponível neste dia.",
};

interface AgendaDoDiaProps {
  data: string; // "yyyy-MM-dd"
  profissionalId: string | null;
  faixa: FaixaExibicao;
  /** Todos os agendamentos: definem o que está reservado. */
  todosAgendamentos: Agendamento[];
  /** Ids que passam no filtro de status da página. */
  idsVisiveis: Set<string>;
  onClickAgendamento?: (ag: Agendamento) => void;
}

export function AgendaDoDia({
  data, profissionalId, faixa, todosAgendamentos, idsVisiveis, onClickAgendamento,
}: AgendaDoDiaProps) {
  const [filtro, setFiltro] = useState<FiltroHorario>("todos");
  const [config, setConfig] = useState<ConfigExpediente | null>(null);
  const [configPronta, setConfigPronta] = useState(false);
  const [livres, setLivres] = useState<string[] | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    getConfigExpediente()
      .then(setConfig)
      .catch(() => setConfig(null)) // segue com o padrão (07:00, 30 min)
      .finally(() => setConfigPronta(true));
  }, []);

  const intervaloMin = config?.intervaloMin ?? 30;
  const diaSemana = new Date(`${data}T12:00:00`).getDay();
  const ancoraMin = horaParaMinutos(config?.dias[diaSemana]?.inicio ?? "07:00");

  useEffect(() => {
    if (!profissionalId || !configPronta) return;
    let atual = true;
    setCarregando(true);
    getHorariosDisponiveis(profissionalId, data, Math.min(intervaloMin, 30))
      .then((slots) => atual && setLivres(slots))
      .catch(() => atual && setLivres(null))
      .finally(() => atual && setCarregando(false));
    return () => {
      atual = false;
    };
    // todosAgendamentos: recarrega os livres depois de criar/editar/cancelar
  }, [profissionalId, configPronta, data, intervaloMin, todosAgendamentos, tentativa]);

  const linhas = useMemo(
    () =>
      montarLinhasDia({
        data, agora: new Date(), faixa, intervaloMin, ancoraMin, livres,
        agendamentos: todosAgendamentos,
      }),
    [data, faixa, intervaloMin, ancoraMin, livres, todosAgendamentos]
  );
  const visiveis = filtrarLinhas(linhas, filtro);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar horários">
        {FILTROS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filtro === f.value}
            onClick={() => setFiltro(f.value)}
            className={cn(
              "px-3 py-1.5 rounded-full border text-xs font-medium transition-colors",
              filtro === f.value
                ? "bg-gold border-gold text-gold-contraste"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
            {!carregando && ` (${filtrarLinhas(linhas, f.value).length})`}
          </button>
        ))}
      </div>

      {!carregando && livres === null && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-sm">
          <span>Não foi possível carregar os horários livres.</span>
          <Button variant="outline" size="sm" onClick={() => setTentativa((n) => n + 1)}>
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar de novo
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        {carregando ? (
          <Carregando texto="Carregando horários do dia" className="divide-y divide-border/40">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-3 min-h-[44px]">
                <Esqueleto className="h-4 w-12" />
                <Esqueleto className="h-4 w-1/3" />
              </div>
            ))}
          </Carregando>
        ) : visiveis.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">{VAZIO[filtro]}</p>
        ) : (
          <ul className="divide-y divide-border/40">
            {visiveis.map((linha) => {
              // Em "Livres", cancelados que já liberaram o horário só confundiriam
              const cartoes =
                filtro === "livres" ? [] : linha.comecam.filter((ag) => idsVisiveis.has(ag.id));
              const continua = linha.continuam.filter((ag) => idsVisiveis.has(ag.id));
              const semDetalhe =
                linha.estado !== "reservado" || (cartoes.length === 0 && continua.length === 0);
              return (
                <li
                  key={linha.horario}
                  data-estado={linha.estado}
                  className="flex items-start gap-3 px-3 py-2 min-h-[44px]"
                >
                  <span className="w-12 shrink-0 pt-1 text-sm font-mono text-foreground">
                    {linha.horario}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1">
                    {semDetalhe && (
                      <p
                        className={cn(
                          "pt-1 text-sm",
                          linha.estado === "livre"
                            ? "font-medium text-emerald-400"
                            : "text-muted-foreground"
                        )}
                      >
                        {TEXTO_ESTADO[linha.estado]}
                      </p>
                    )}
                    {continua.map((ag) => (
                      <p key={ag.id} className="pt-1 text-xs text-muted-foreground truncate">
                        {ag.clientes?.nome?.split(" ")[0] || "Reservado"} · até{" "}
                        {minutosParaHora(
                          (horaParaMinutos(formatTime(ag.data_hora)) + duracaoAgendamento(ag)) % 1440
                        )}
                      </p>
                    ))}
                    {cartoes.map((ag) => (
                      <button
                        key={ag.id}
                        type="button"
                        onClick={() => onClickAgendamento?.(ag)}
                        className={cn(
                          "w-full flex items-center gap-2.5 text-left rounded-lg border px-2.5 py-1.5 text-xs novo:text-sm transition-opacity hover:opacity-80",
                          getStatusColor(ag.status)
                        )}
                      >
                        {ag.servicos && <Unha categoria={ag.servicos.categoria} className="w-6 h-9" />}
                        <span className="min-w-0">
                          <span className="block font-semibold truncate">
                            {formatTime(ag.data_hora)} {ag.clientes?.nome || "—"}
                          </span>
                          <span className="block opacity-80 truncate">
                            {ag.servicos?.nome || "—"} · {ag.status}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
