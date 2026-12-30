"use client";

import { useCallback, useRef, useState } from "react";

/** Marca o que está em andamento, por id: dá retorno na hora e impede o clique duplo. */
export function useOcupado() {
  const emAndamento = useRef(new Set<string>());
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  const executar = useCallback(async (id: string, acao: () => Promise<unknown>) => {
    if (emAndamento.current.has(id)) return;
    emAndamento.current.add(id);
    setIds(new Set(emAndamento.current));
    try {
      await acao();
    } finally {
      emAndamento.current.delete(id);
      setIds(new Set(emAndamento.current));
    }
  }, []);

  return { ocupado: (id: string) => ids.has(id), executar };
}
