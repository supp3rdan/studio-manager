"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { LogoDoTema } from "@/components/tema/logo";
import { salvarTema } from "@/lib/queries/tema";
import { TEMAS, ehTema, type TemaId } from "@/lib/temas";
import { cn } from "@/lib/utils";

export function SeletorTema() {
  const [atual, setAtual] = useState<TemaId | null>(null);
  const [salvando, setSalvando] = useState<TemaId | null>(null);

  useEffect(() => {
    const ler = () => {
      const tema = document.documentElement.dataset.tema;
      setAtual(ehTema(tema) ? tema : null);
    };
    ler();
    const observador = new MutationObserver(ler);
    observador.observe(document.documentElement, { attributeFilter: ["data-tema"] });
    return () => observador.disconnect();
  }, []);

  const escolher = async (tema: TemaId) => {
    if (tema === atual || salvando) return;
    setSalvando(tema);
    try {
      await salvarTema(tema);
      window.location.reload();
    } catch {
      setSalvando(null);
      toast.error("Não foi possível trocar o visual. Tente de novo.");
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" role="group" aria-label="Escolha o visual">
      {TEMAS.map((t) => {
        const ativo = t.id === atual;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={ativo}
            disabled={!!salvando}
            onClick={() => escolher(t.id)}
            className={cn(
              "text-left rounded-2xl border-2 bg-surface overflow-hidden transition-colors disabled:cursor-wait",
              ativo ? "border-gold" : "border-border hover:border-gold/50"
            )}
          >
            {/* Amostra: data-tema troca os tokens só aqui dentro */}
            <span data-tema={t.id} aria-hidden="true" className="block bg-background text-foreground font-sans p-4">
              <span className="flex items-center gap-2">
                <LogoDoTema tema={t.id} className="w-7 h-7" />
                <span className="fonte-titulo font-semibold text-lg">Quarta, 23</span>
              </span>
              <span className="mt-3 flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-2">
                <span>
                  <span className="block text-sm font-semibold">Ana Lima</span>
                  <span className="block text-xs text-muted-foreground">Limpeza de pele</span>
                </span>
                <span className="text-sm font-semibold text-gold">09:00</span>
              </span>
              <span className="mt-3 block rounded-lg bg-gold text-gold-contraste text-center text-sm font-semibold py-2">
                Agendar horário
              </span>
            </span>
            <span className="flex items-center justify-between gap-3 p-4 border-t border-border">
              <span>
                <span className="block font-semibold text-foreground">{t.nome}</span>
                <span className="block text-sm text-muted-foreground">{t.descricao}</span>
              </span>
              {salvando === t.id ? (
                <Loader2 className="w-5 h-5 shrink-0 animate-spin text-gold" />
              ) : (
                ativo && <Check className="w-5 h-5 shrink-0 text-gold" aria-label="Em uso" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
