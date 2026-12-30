"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { mascararTelefone, soDigitos } from "@/lib/formatos";

/**
 * Formata o telefone enquanto a pessoa digita ou cola, sem tirar o cursor do
 * lugar. Funciona com `register`; ao salvar, use `normalizarTelefone`.
 */
export const CampoTelefone = React.forwardRef<HTMLInputElement, InputProps>(
  ({ onChange, ...props }, ref) => (
    <Input
      ref={ref}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      placeholder="(99) 99999-9999"
      {...props}
      onChange={(e) => {
        const campo = e.target;
        const cursor = campo.selectionStart ?? campo.value.length;
        const noFim = cursor === campo.value.length;
        const antes = soDigitos(campo.value.slice(0, cursor)).length;
        campo.value = mascararTelefone(campo.value);
        if (!noFim) {
          let pos = 0;
          for (let vistos = 0; pos < campo.value.length && vistos < antes; pos++) {
            if (/\d/.test(campo.value[pos])) vistos++;
          }
          campo.setSelectionRange(pos, pos);
        }
        onChange?.(e);
      }}
    />
  )
);
CampoTelefone.displayName = "CampoTelefone";
