/** Entrada tolerante: aceita qualquer formato digitado ou colado e normaliza. */

export const soDigitos = (valor: string | null | undefined) => (valor ?? "").replace(/\D/g, "");

/** Só dígitos, sem o 55 do Brasil nem o zero de operadora. É o formato salvo no banco. */
export function normalizarTelefone(valor: string | null | undefined): string {
  let d = soDigitos(valor).replace(/^0+/, "");
  if (d.startsWith("55") && (d.length >= 12 || /^\s*\+/.test(valor ?? ""))) d = d.slice(2);
  return d.replace(/^0+/, "").slice(0, 15);
}

export function telefoneValido(valor: string | null | undefined): boolean {
  const d = normalizarTelefone(valor);
  return d.length >= 10 && d.length <= 15;
}

/** "(92) 99999-9999", inclusive enquanto a pessoa ainda está digitando. */
export function mascararTelefone(valor: string | null | undefined): string {
  const bruto = valor ?? "";
  // "+5", "+55": ainda é o código do país. "+1...": número de fora, não mexe
  if (/^\s*\+/.test(bruto) && !(soDigitos(bruto).startsWith("55") && soDigitos(bruto).length > 2)) {
    return `+${soDigitos(bruto).slice(0, 15)}`;
  }
  const d = normalizarTelefone(bruto);
  if (d.length === 0) return "";
  if (d.length > 11) return d;
  if (d.length <= 2) return `(${d}`;
  const numero = d.slice(2);
  // Celular (começa com 9) quebra em 5 + 4; fixo, em 4 + 4
  const corte = numero.length === 9 || (numero.startsWith("9") && numero.length < 8) ? 5 : 4;
  return numero.length > corte
    ? `(${d.slice(0, 2)}) ${numero.slice(0, corte)}-${numero.slice(corte)}`
    : `(${d.slice(0, 2)}) ${numero}`;
}

/** "1.250,00", "R$ 120,5", "120.50" e 120.5 viram número. Vazio ou inválido: null. */
export function lerMoeda(valor: string | null | undefined): number | null {
  let t = (valor ?? "").replace(/[^\d.,-]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/\d/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export const escreverMoeda = (valor: number | null | undefined) =>
  valor == null || Number.isNaN(valor)
    ? ""
    : valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
