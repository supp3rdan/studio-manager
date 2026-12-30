"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Bloco cinza no lugar do conteúdo que está chegando. */
export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rounded bg-realce/5 animate-pulse", className)} />;
}

/** Aparece só quando o carregamento passa do esperado, para a tela nunca parecer travada. */
export function AvisoDemora({ aposMs = 6000 }: { aposMs?: number }) {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDemorou(true), aposMs);
    return () => clearTimeout(t);
  }, [aposMs]);
  return demorou ? (
    <p className="py-2 text-center text-xs text-muted-foreground">
      Está demorando mais que o normal. Confira sua internet; continuamos tentando.
    </p>
  ) : null;
}

/** Envolve um esqueleto e avisa o leitor de tela do que está carregando. */
export function Carregando({ texto, className, children }: {
  texto: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{texto}</span>
      {children}
      <AvisoDemora />
    </div>
  );
}

/** Páginas internas: título, subtítulo e linhas. */
export function EsqueletoPagina() {
  return (
    <Carregando texto="Carregando página" className="space-y-6">
      <div className="space-y-2">
        <Esqueleto className="h-8 w-44" />
        <Esqueleto className="h-4 w-64 max-w-full" />
      </div>
      <Esqueleto className="h-28 rounded-xl border border-border bg-surface" />
      <Esqueleto className="h-28 rounded-xl border border-border bg-surface" />
      <Esqueleto className="h-28 rounded-xl border border-border bg-surface" />
    </Carregando>
  );
}

/** Login, cadastro e recuperação: logo, título e cartão com campos. */
export function EsqueletoAcesso({ campos }: { campos: number }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-10 px-4">
      <Carregando texto="Carregando" className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <Esqueleto className="w-16 h-16 rounded-2xl mb-4" />
          <Esqueleto className="h-9 w-56" />
          <Esqueleto className="h-4 w-40 mt-2" />
        </div>
        <div className="bg-surface border border-border rounded-2xl p-8 space-y-5">
          {Array.from({ length: campos }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Esqueleto className="h-4 w-20" />
              <Esqueleto className="h-10 rounded-lg" />
            </div>
          ))}
          <Esqueleto className="h-11 rounded-lg" />
        </div>
      </Carregando>
    </div>
  );
}

export function EsqueletoServicosPublicos() {
  return (
    <Carregando texto="Carregando serviços" className="space-y-4">
      <div className="flex gap-2">
        <Esqueleto className="h-[38px] w-20 rounded-xl" />
        <Esqueleto className="h-[38px] w-28 rounded-xl" />
        <Esqueleto className="h-[38px] w-24 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <Esqueleto className="h-5 w-20 rounded-full" />
                <Esqueleto className="h-6 w-40" />
              </div>
              <Esqueleto className="h-7 w-20" />
            </div>
            <div className="pt-2 border-t border-border/60 flex items-center justify-between">
              <Esqueleto className="h-4 w-14" />
              <Esqueleto className="h-9 w-36 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </Carregando>
  );
}

/** Página pública do profissional, com as medidas da página pronta. */
export function EsqueletoPerfilPublico() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b border-border bg-surface/80" />
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <Carregando texto="Carregando informações do profissional">
          <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <Esqueleto className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shrink-0" />
              <div className="space-y-2">
                <Esqueleto className="h-7 w-44" />
                <Esqueleto className="h-4 w-28" />
                <Esqueleto className="h-5 w-36" />
              </div>
            </div>
            <Esqueleto className="h-11 w-full sm:w-52 rounded-xl" />
          </div>
        </Carregando>
        <div className="space-y-4">
          <Esqueleto className="h-7 w-48" />
          <EsqueletoServicosPublicos />
        </div>
      </div>
    </div>
  );
}
