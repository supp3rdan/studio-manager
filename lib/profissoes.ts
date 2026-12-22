import type { LocalAgendamento, Perfil } from "@/types/database";

/**
 * Catálogo de profissões. Para incluir uma nova, basta acrescentar um item aqui:
 * o banco aceita qualquer id no formato [a-z_].
 */
export interface Profissao {
  id: string;
  nome: string;
  /** Como o local de atendimento aparece ("Studio" é o valor gravado no banco). */
  local: string;
  noLocal: string;
  rotuloNegocio: string;
  exemploNegocio: string;
  exemploServico: string;
  dicaObservacoes: string;
  /** Categoria → duração sugerida (min). */
  categorias: Record<string, number>;
  /** Serviços prontos para cadastrar em lote: [nome, categoria, duração]. */
  modelos: [nome: string, categoria: string, duracao: number][];
  /** Ficha do cliente: "massagem" inclui regiões do corpo e pressão. */
  ficha?: "massagem" | "basica";
}

const DICA_PADRAO = "Preferências, alergias ou detalhes...";

/** Modelo original do sistema; vale para quem se cadastrou antes das profissões. */
const LEGADO: Profissao = {
  id: "cilios_sobrancelhas",
  nome: "Designer de cílios e sobrancelhas",
  local: "Studio",
  noLocal: "No Studio",
  rotuloNegocio: "Nome do Studio",
  exemploNegocio: "Studio Elegance",
  exemploServico: "Volume Russo",
  dicaObservacoes: DICA_PADRAO,
  categorias: { "Cílios": 60, "Sobrancelhas": 30, "Depilação": 60 },
  modelos: [
    ["Volume Russo", "Cílios", 120],
    ["Fio a Fio", "Cílios", 120],
    ["Manutenção de cílios", "Cílios", 60],
    ["Design de sobrancelhas", "Sobrancelhas", 30],
    ["Design com henna", "Sobrancelhas", 45],
    ["Depilação de buço", "Depilação", 15],
  ],
};

export const PROFISSOES: Profissao[] = [
  {
    id: "massoterapeuta",
    nome: "Massoterapeuta",
    local: "Espaço",
    noLocal: "No espaço de atendimento",
    rotuloNegocio: "Nome do Espaço",
    exemploNegocio: "Espaço Bem-Estar",
    exemploServico: "Massagem relaxante 60 min",
    dicaObservacoes: "Região com tensão, preferência de pressão...",
    categorias: {
      "Relaxante": 60,
      "Terapêutica": 60,
      "Desportiva": 60,
      "Drenagem Linfática": 60,
      "Modeladora": 60,
      "Pedras Quentes e Bambu": 75,
      "Orientais e Reflexologia": 60,
      "Ventosaterapia": 40,
      "Quick Massage": 20,
      "Gestantes": 60,
    },
    modelos: [
      ["Massagem relaxante 30 min", "Relaxante", 30],
      ["Massagem relaxante 60 min", "Relaxante", 60],
      ["Massagem relaxante 90 min", "Relaxante", 90],
      ["Massagem terapêutica", "Terapêutica", 60],
      ["Liberação miofascial", "Terapêutica", 60],
      ["Massagem desportiva", "Desportiva", 60],
      ["Drenagem linfática", "Drenagem Linfática", 60],
      ["Massagem modeladora", "Modeladora", 60],
      ["Massagem com pedras quentes", "Pedras Quentes e Bambu", 75],
      ["Bambuterapia", "Pedras Quentes e Bambu", 60],
      ["Shiatsu", "Orientais e Reflexologia", 60],
      ["Reflexologia podal", "Orientais e Reflexologia", 40],
      ["Ventosaterapia", "Ventosaterapia", 40],
      ["Quick massage", "Quick Massage", 20],
      ["Massagem para gestantes", "Gestantes", 60],
    ],
    ficha: "massagem",
  },
  {
    id: "barbeiro",
    nome: "Barbeiro(a)",
    local: "Barbearia",
    noLocal: "Na barbearia",
    rotuloNegocio: "Nome da Barbearia",
    exemploNegocio: "Barbearia Central",
    exemploServico: "Corte degradê",
    dicaObservacoes: "Estilo de corte, preferências...",
    categorias: { "Cabelo": 30, "Barba": 30, "Combos": 60, "Sobrancelha": 15, "Química e Coloração": 60 },
    modelos: [
      ["Corte masculino", "Cabelo", 30],
      ["Corte degradê", "Cabelo", 45],
      ["Corte infantil", "Cabelo", 30],
      ["Barba completa", "Barba", 30],
      ["Corte + barba", "Combos", 60],
      ["Sobrancelha", "Sobrancelha", 15],
      ["Pigmentação de barba", "Química e Coloração", 45],
      ["Platinado", "Química e Coloração", 120],
    ],
  },
  {
    id: "cabeleireiro",
    nome: "Cabeleireiro(a)",
    local: "Salão",
    noLocal: "No salão",
    rotuloNegocio: "Nome do Salão",
    exemploNegocio: "Salão Bela Vida",
    exemploServico: "Corte feminino",
    dicaObservacoes: "Tamanho do cabelo, químicas anteriores...",
    categorias: { "Corte": 60, "Escova e Finalização": 45, "Coloração": 120, "Tratamentos": 60, "Alisamento": 180, "Penteados": 90 },
    modelos: [
      ["Corte feminino", "Corte", 60],
      ["Escova", "Escova e Finalização", 45],
      ["Coloração", "Coloração", 120],
      ["Mechas", "Coloração", 240],
      ["Hidratação", "Tratamentos", 60],
      ["Escova progressiva", "Alisamento", 180],
      ["Penteado para festa", "Penteados", 90],
    ],
  },
  {
    id: "manicure",
    nome: "Manicure e nail designer",
    local: "Studio",
    noLocal: "No studio",
    rotuloNegocio: "Nome do Studio",
    exemploNegocio: "Studio das Unhas",
    exemploServico: "Pé e mão",
    dicaObservacoes: DICA_PADRAO,
    categorias: { "Mãos": 45, "Pés": 45, "Combos": 90, "Alongamento": 120, "Manutenção": 90 },
    modelos: [
      ["Manicure", "Mãos", 45],
      ["Esmaltação em gel", "Mãos", 60],
      ["Pedicure", "Pés", 45],
      ["Pé e mão", "Combos", 90],
      ["Alongamento em gel", "Alongamento", 150],
      ["Manutenção de alongamento", "Manutenção", 90],
    ],
  },
  LEGADO,
  {
    id: "esteticista",
    nome: "Esteticista",
    local: "Clínica",
    noLocal: "Na clínica",
    rotuloNegocio: "Nome da Clínica ou Espaço",
    exemploNegocio: "Clínica Pele Leve",
    exemploServico: "Limpeza de pele",
    dicaObservacoes: "Tipo de pele, alergias...",
    categorias: { "Facial": 60, "Corporal": 60, "Drenagem Linfática": 60, "Depilação": 60 },
    modelos: [
      ["Limpeza de pele", "Facial", 90],
      ["Peeling", "Facial", 45],
      ["Massagem modeladora", "Corporal", 60],
      ["Drenagem linfática", "Drenagem Linfática", 60],
    ],
    ficha: "basica",
  },
  {
    id: "podologo",
    nome: "Podólogo(a)",
    local: "Consultório",
    noLocal: "No consultório",
    rotuloNegocio: "Nome do Consultório",
    exemploNegocio: "Consultório Passo Leve",
    exemploServico: "Podoprofilaxia",
    dicaObservacoes: "O que está incomodando, diabetes, alergias...",
    categorias: { "Podoprofilaxia": 60, "Tratamentos": 60, "Reflexologia": 40 },
    modelos: [
      ["Podoprofilaxia", "Podoprofilaxia", 60],
      ["Tratamento de unha encravada", "Tratamentos", 60],
      ["Reflexologia podal", "Reflexologia", 40],
    ],
    ficha: "basica",
  },
  {
    id: "maquiador",
    nome: "Maquiador(a)",
    local: "Studio",
    noLocal: "No studio",
    rotuloNegocio: "Nome do Studio",
    exemploNegocio: "Studio Make",
    exemploServico: "Maquiagem social",
    dicaObservacoes: "Tipo de evento, horário, alergias...",
    categorias: { "Social": 60, "Noivas": 120, "Cursos": 120 },
    modelos: [
      ["Maquiagem social", "Social", 60],
      ["Maquiagem de noiva", "Noivas", 120],
      ["Automaquiagem", "Cursos", 120],
    ],
  },
  {
    id: "tatuador",
    nome: "Tatuador(a) e body piercer",
    local: "Estúdio",
    noLocal: "No estúdio",
    rotuloNegocio: "Nome do Estúdio",
    exemploNegocio: "Estúdio Traço",
    exemploServico: "Tatuagem pequena",
    dicaObservacoes: "Ideia, tamanho e local do corpo...",
    categorias: { "Tatuagem": 120, "Piercing": 30, "Retoque": 60, "Orçamento": 30 },
    modelos: [
      ["Tatuagem pequena", "Tatuagem", 60],
      ["Sessão de tatuagem", "Tatuagem", 180],
      ["Perfuração", "Piercing", 30],
      ["Retoque", "Retoque", 60],
    ],
  },
  {
    id: "personal_trainer",
    nome: "Personal trainer",
    local: "Academia",
    noLocal: "Na academia",
    rotuloNegocio: "Nome do Negócio",
    exemploNegocio: "Treino em Dia",
    exemploServico: "Aula individual",
    dicaObservacoes: "Objetivo, experiência, limitações...",
    categorias: { "Treino Individual": 60, "Treino em Dupla": 60, "Avaliação": 60 },
    modelos: [
      ["Aula individual", "Treino Individual", 60],
      ["Aula em dupla", "Treino em Dupla", 60],
      ["Avaliação inicial", "Avaliação", 60],
    ],
  },
  {
    id: "outro",
    nome: "Outra profissão",
    local: "Estabelecimento",
    noLocal: "No local de atendimento",
    rotuloNegocio: "Nome do Negócio",
    exemploNegocio: "Meu Negócio",
    exemploServico: "Atendimento",
    dicaObservacoes: "Preferências ou detalhes...",
    categorias: { "Atendimento": 60 },
    modelos: [],
  },
];

type PerfilProfissao = Pick<Perfil, "profissao" | "profissao_personalizada" | "categorias">;

export function getProfissao(id: string | null | undefined): Profissao {
  return PROFISSOES.find((p) => p.id === id) ?? LEGADO;
}

/** Nome exibido; null para quem nunca escolheu (cadastros antigos). */
export function nomeProfissao(perfil: PerfilProfissao | null | undefined): string | null {
  if (!perfil?.profissao) return null;
  if (perfil.profissao === "outro") return perfil.profissao_personalizada || null;
  return getProfissao(perfil.profissao).nome;
}

/** A migration 014 já foi executada? Antes dela, o app funciona como sempre. */
export function suportaProfissoes(perfil: object | null | undefined): boolean {
  return !!perfil && "profissao" in perfil;
}

export function rotuloLocal(local: LocalAgendamento, profissao?: string | null): string {
  return local === "Studio" ? getProfissao(profissao).local : local;
}

/** Para mensagens em que a profissão não é conhecida (e-mails, área do cliente). */
export function rotuloLocalNeutro(local: string): string {
  return local === "Studio" ? "No estabelecimento" : local;
}

export const MAX_CATEGORIAS = 40;
export const MAX_NOME_CATEGORIA = 40;

export function normalizarCategoria(nome: string): string {
  return nome.trim().replace(/\s+/g, " ").slice(0, MAX_NOME_CATEGORIA).trim();
}

const chave = (nome: string) => nome.toLocaleLowerCase("pt-BR");

export function unirCategorias(...listas: string[][]): string[] {
  const vistas = new Map<string, string>();
  for (const nome of listas.flat()) {
    if (!vistas.has(chave(nome))) vistas.set(chave(nome), nome);
  }
  return Array.from(vistas.values());
}

/** Lista do profissional + qualquer categoria que ainda tenha serviço. */
export function categoriasDoPerfil(
  perfil: PerfilProfissao | null | undefined,
  emUso: string[] = []
): string[] {
  const base = perfil?.categorias ?? Object.keys(getProfissao(perfil?.profissao).categorias);
  // Set exato: "barba" e "Barba" em serviços diferentes não podem esconder um ao outro
  return Array.from(new Set([...base, ...emUso]));
}

export function duracaoSugerida(categoria: string, profissao?: string | null): number {
  const daProfissao = getProfissao(profissao).categorias[categoria];
  if (daProfissao) return daProfissao;
  return PROFISSOES.find((p) => p.categorias[categoria])?.categorias[categoria] ?? 30;
}
