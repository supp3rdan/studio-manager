/** Identidades visuais do app. Cores e formas ficam em app/temas.css. */
export const TEMAS = [
  { id: "classico", nome: "Clássico", descricao: "Preto e dourado, o visual original.", corBarra: "#0A0A0A" },
  { id: "argila", nome: "Argila", descricao: "Calma de spa, em verde e rosa de argila.", corBarra: "#F4F7F0" },
  { id: "esmalte", nome: "Esmalte", descricao: "Alegre e marcante, com cores de esmalte.", corBarra: "#FFF5F8" },
  { id: "serum", nome: "Sérum", descricao: "Limpo como clínica, em azul e pêssego.", corBarra: "#F3F6FC" },
] as const;

export type TemaId = (typeof TEMAS)[number]["id"];

export const TEMA_ORIGINAL: TemaId = "classico";
/** Visitantes e contas novas. */
export const TEMA_PADRAO: TemaId = "argila";
export const CHAVE_TEMA = "tema";

/** Contas criadas antes desta data continuam no visual original até trocarem. */
const LANCAMENTO_DOS_TEMAS = Date.parse("2026-12-23T04:00:00Z");

export function ehTema(valor: unknown): valor is TemaId {
  return TEMAS.some((t) => t.id === valor);
}

export function temaDoUsuario(user: {
  created_at?: string;
  user_metadata?: { tema?: unknown } | null;
}): TemaId {
  const escolhido = user.user_metadata?.tema;
  if (ehTema(escolhido)) return escolhido;
  const criadaEm = Date.parse(user.created_at ?? "");
  return criadaEm >= LANCAMENTO_DOS_TEMAS ? TEMA_PADRAO : TEMA_ORIGINAL;
}

export function aplicarTema(tema: TemaId): void {
  document.documentElement.dataset.tema = tema;
  const cor = TEMAS.find((t) => t.id === tema)?.corBarra;
  if (cor) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", cor);
  try {
    localStorage.setItem(CHAVE_TEMA, tema);
  } catch {
    // armazenamento bloqueado: vale só nesta página
  }
}

/**
 * Roda no <head>, antes de pintar a tela, para não piscar o tema errado.
 * Quem já estava logado e ainda não tem tema neste aparelho começa no original;
 * TemaSync confirma em seguida pela conta.
 */
export const SCRIPT_TEMA = `(function(){var c=${JSON.stringify(
  Object.fromEntries(TEMAS.map((t) => [t.id, t.corBarra]))
)},t=null;try{t=localStorage.getItem("${CHAVE_TEMA}")}catch(e){}
if(!c[t]){t=/(^|; )sb-[^=]*auth-token/.test(document.cookie)?"${TEMA_ORIGINAL}":"${TEMA_PADRAO}"}
document.documentElement.dataset.tema=t;
var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",c[t])})()`;
