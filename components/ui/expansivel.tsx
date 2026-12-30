"use client";

import { useEffect, useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExpansivelProps {
  titulo: string;
  /** O que está valendo, visível mesmo fechado. */
  resumo?: React.ReactNode;
  abertoInicial?: boolean;
  /** Abre quando fica verdadeiro ou muda de número (ex.: tentou salvar com erro dentro). */
  forcarAberto?: boolean | number;
  children: React.ReactNode;
}

/** Guarda o que é opcional ou já tem resposta. Os campos continuam no formulário. */
export function Expansivel({ titulo, resumo, abertoInicial = false, forcarAberto = false, children }: ExpansivelProps) {
  const id = useId();
  const [aberto, setAberto] = useState(abertoInicial);

  useEffect(() => {
    if (forcarAberto) setAberto(true);
  }, [forcarAberto]);

  return (
    <div className="rounded-xl border border-border">
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto((a) => !a)}
        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 min-h-[44px] text-left"
      >
        <span className="min-w-0">
          <span className="block text-sm font-medium text-foreground">{titulo}</span>
          {resumo && !aberto && (
            <span className="block text-xs text-muted-foreground truncate">{resumo}</span>
          )}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn("w-4 h-4 shrink-0 text-muted-foreground transition-transform", aberto && "rotate-180")}
        />
      </button>
      <div id={id} hidden={!aberto} className="px-3 pb-3 space-y-4">
        {children}
      </div>
    </div>
  );
}
