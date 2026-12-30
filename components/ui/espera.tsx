"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

const chaveDe = (id: string) => `espera:${id}`;

function lerMedia(id: string): number | null {
  try {
    const v = Number(localStorage.getItem(chaveDe(id)));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

function guardarDuracao(id: string, ms: number) {
  if (ms < 300 || ms > 60_000) return;
  try {
    const media = lerMedia(id);
    localStorage.setItem(chaveDe(id), String(Math.round(media ? media * 0.6 + ms * 0.4 : ms)));
  } catch {
    // sem armazenamento: só fica sem estimativa
  }
}

function mensagem(fazendo: string, ms: number, media: number | null): string {
  if (ms > Math.max(8000, (media ?? 0) * 2)) return "Demorando mais que o normal, aguarde...";
  if (!media || media < 2500 || ms < 1000) return fazendo;
  return ms < media ? `${fazendo} ~${Math.ceil((media - ms) / 1000)} s` : "Quase lá...";
}

/**
 * Texto de um botão enquanto o servidor trabalha. A estimativa é a média das
 * últimas vezes neste aparelho; se passar dela, a mensagem muda em vez de parar.
 */
export function Espera({ id, children }: { id: string; children: string }) {
  const [ms, setMs] = useState(0);
  const [media, setMedia] = useState<number | null>(null);

  useEffect(() => {
    const inicio = Date.now();
    setMedia(lerMedia(id));
    const t = setInterval(() => setMs(Date.now() - inicio), 500);
    return () => {
      clearInterval(t);
      guardarDuracao(id, Date.now() - inicio);
    };
  }, [id]);

  const texto = mensagem(children, ms, media);
  return (
    <>
      <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
      <span aria-hidden="true">{texto}</span>
      {/* Sem a contagem, para o leitor de tela não repetir a cada segundo */}
      <span role="status" className="sr-only">{texto.replace(/ ~\d+ s$/, "")}</span>
    </>
  );
}
