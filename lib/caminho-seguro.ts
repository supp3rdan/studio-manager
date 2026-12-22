/**
 * Valida o destino recebido em ?next=. Só aceita caminhos deste site: endereços
 * como "//site.com", "/\site.com" ou "@site.com" levariam a pessoa para fora
 * logo depois do login (golpe de phishing).
 */
export function caminhoSeguro(destino: string | null | undefined): string | null {
  if (!destino || !destino.startsWith("/") || destino.includes("\\")) return null;
  const base = "https://interno.invalid";
  try {
    const url = new URL(destino, base);
    // "/.//site.com" vira "//site.com" depois de normalizado
    if (url.origin !== base || url.pathname.startsWith("//")) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}
