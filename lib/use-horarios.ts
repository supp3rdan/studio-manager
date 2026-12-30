"use client";

import { useEffect, useState } from "react";
import { getHorariosDisponiveis } from "@/lib/queries/indisponibilidades";

type Estado = "parado" | "carregando" | "pronto" | "erro";

/** Horários livres de um dia. Trocar de dia descarta a resposta do anterior. */
export function useHorarios(profissionalId: string | undefined, data: string, duracao: number) {
  const [horarios, setHorarios] = useState<string[]>([]);
  const [estado, setEstado] = useState<Estado>("parado");
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    setHorarios([]);
    if (!profissionalId || !data) {
      setEstado("parado");
      return;
    }
    let atual = true;
    setEstado("carregando");
    getHorariosDisponiveis(profissionalId, data, duracao)
      .then((lista) => {
        if (!atual) return;
        setHorarios(lista);
        setEstado("pronto");
      })
      .catch(() => atual && setEstado("erro"));
    return () => {
      atual = false;
    };
  }, [profissionalId, data, duracao, tentativa]);

  return { horarios, estado, tentarDeNovo: () => setTentativa((n) => n + 1) };
}
