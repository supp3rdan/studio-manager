"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { escreverMoeda, lerMoeda } from "@/lib/formatos";

interface CampoMoedaProps extends Omit<InputProps, "value" | "onChange" | "type"> {
  value: number | null | undefined;
  onChange: (valor: number | null) => void;
}

/** Aceita "120,5", "R$ 1.250,00" ou "120.50" e arruma ao sair do campo. */
export const CampoMoeda = React.forwardRef<HTMLInputElement, CampoMoedaProps>(
  ({ value, onChange, onBlur, ...props }, ref) => {
    const [texto, setTexto] = React.useState(() => escreverMoeda(value));

    // Só reescreve quando o valor muda por fora (ex.: preço do serviço escolhido)
    React.useEffect(() => {
      setTexto((atual) => (lerMoeda(atual) === (value ?? null) ? atual : escreverMoeda(value)));
    }, [value]);

    return (
      <Input
        ref={ref}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        {...props}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          onChange(lerMoeda(e.target.value));
        }}
        onBlur={(e) => {
          setTexto(escreverMoeda(lerMoeda(texto)));
          onBlur?.(e);
        }}
      />
    );
  }
);
CampoMoeda.displayName = "CampoMoeda";
