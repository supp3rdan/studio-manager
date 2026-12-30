"use client";

import { Button } from "@/components/ui/button";
import { Carregando, Esqueleto } from "@/components/ui/esqueleto";
import type { useHorarios } from "@/lib/use-horarios";
import { cn, formatTime } from "@/lib/utils";

interface GradeHorariosProps {
  consulta: ReturnType<typeof useHorarios>;
  valor: string;
  onEscolher: (horario: string) => void;
  /** Mostrado quando o dia não tem horário livre. */
  vazio: React.ReactNode;
}

export function GradeHorarios({ consulta, valor, onEscolher, vazio }: GradeHorariosProps) {
  const { horarios, estado, tentarDeNovo } = consulta;

  if (estado === "carregando") {
    return (
      <Carregando texto="Verificando horários livres" className="grid grid-cols-4 gap-2 [&>p]:col-span-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Esqueleto key={i} className="h-[34px] rounded-lg" />
        ))}
      </Carregando>
    );
  }
  if (estado === "erro") {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-xs">
        <span>Não foi possível carregar os horários.</span>
        <Button type="button" size="sm" variant="outline" onClick={tentarDeNovo}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  if (horarios.length === 0) return <>{vazio}</>;

  return (
    <div role="group" aria-label="Horários livres" className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
      {horarios.map((h) => (
        <button
          key={h}
          type="button"
          aria-pressed={valor === h}
          onClick={() => onEscolher(h)}
          className={cn(
            "py-2 px-1 rounded-lg border text-xs font-medium transition-all",
            valor === h
              ? "border-gold bg-gold text-gold-contraste shadow-md shadow-gold/20"
              : "border-border bg-background text-foreground hover:border-gold/40 hover:bg-gold/5"
          )}
        >
          {h.length === 5 ? h : formatTime(h)}
        </button>
      ))}
    </div>
  );
}
