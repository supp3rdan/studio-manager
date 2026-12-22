/** Últimos `quantidade` meses até `hoje` ("yyyy-MM-dd" em Manaus), do mais antigo ao atual: "yyyy-MM". */
export function ultimosMeses(hoje: string, quantidade: number): string[] {
  const [ano, mes] = hoje.split("-").map(Number);
  return Array.from({ length: quantidade }, (_, i) => {
    // Conta em meses inteiros: subtrair de uma data no dia 31 pula meses curtos
    const total = ano * 12 + (mes - 1) - (quantidade - 1 - i);
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
  });
}
