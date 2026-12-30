/** Última forma de pagamento usada neste aparelho; Pix é a mais comum no Brasil. */
const CHAVE = "ultimo-pagamento";
const PADRAO = "Pix";

export function lerUltimoPagamento(): string {
  try {
    return localStorage.getItem(CHAVE) || PADRAO;
  } catch {
    return PADRAO;
  }
}

export function guardarUltimoPagamento(forma: string | null | undefined): void {
  if (!forma) return;
  try {
    localStorage.setItem(CHAVE, forma);
  } catch {
    // sem armazenamento: volta ao Pix na próxima vez
  }
}
