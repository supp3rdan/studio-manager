import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TemaId } from "@/lib/temas";

export function LogoArgila({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M7 29C3 16 14 5 26 5c13 0 18 11 16 22-2 10-11 17-20 16-8 0-13-6-15-14Z" fill="#34432F" />
      <path d="M15 29c6 5 17 2 19-8" stroke="#E3BDB6" strokeWidth="5.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function LogoEsmalte({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M3 25c0-9 4-14 9.500-14S22 16 22 25v14a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z" fill="#E884A6" />
      <path d="M26 19c0-10 4-15 9.500-15S45 9 45 19v20a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5Z" fill="#FF6F4E" />
      <path d="M8.500 19v13M31.500 14v17" stroke="#fff" strokeOpacity=".7" strokeWidth="2.600" strokeLinecap="round" />
    </svg>
  );
}

export function LogoSerum({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect x="18" y="3" width="12" height="6" rx="1.500" fill="#14264D" />
      <path d="M12 12h24v23a9 9 0 0 1-9 9h-6a9 9 0 0 1-9-9Z" fill="#fff" stroke="#14264D" strokeWidth="2.200" />
      <path d="M15 24h18v11a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6Z" fill="#F4A68C" />
    </svg>
  );
}

/** Marca do tema ativo (escolhida por CSS, sem piscar no carregamento). */
export function Logo({ className }: { className?: string }) {
  return (
    <>
      <Sparkles className={cn(className, "novo:hidden")} />
      <LogoArgila className="hidden argila:block w-full h-full" />
      <LogoEsmalte className="hidden esmalte:block w-full h-full" />
      <LogoSerum className="hidden serum:block w-full h-full" />
    </>
  );
}

export function LogoDoTema({ tema, className }: { tema: TemaId; className?: string }) {
  if (tema === "argila") return <LogoArgila className={className} />;
  if (tema === "esmalte") return <LogoEsmalte className={className} />;
  if (tema === "serum") return <LogoSerum className={className} />;
  return <Sparkles className={cn(className, "text-gold")} />;
}
