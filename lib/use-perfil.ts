"use client";

import { useEffect, useState } from "react";
import { getPerfilAtual } from "@/lib/queries/perfis";
import type { Perfil } from "@/types/database";

const EVENTO = "perfil-atualizado";

/** Avisa todas as telas abertas que o perfil mudou (ex.: nova profissão). */
export function publicarPerfil(perfil: Perfil): void {
  window.dispatchEvent(new CustomEvent<Perfil>(EVENTO, { detail: perfil }));
}

export function usePerfil(): Perfil | null {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  useEffect(() => {
    let ativo = true;
    getPerfilAtual().then((p) => ativo && setPerfil(p)).catch(() => {});
    const aoMudar = (e: Event) => setPerfil((e as CustomEvent<Perfil>).detail);
    window.addEventListener(EVENTO, aoMudar);
    return () => {
      ativo = false;
      window.removeEventListener(EVENTO, aoMudar);
    };
  }, []);
  return perfil;
}
