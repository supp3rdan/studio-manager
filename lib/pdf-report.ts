import type { jsPDF as JsPDF } from "jspdf";
import { rotuloLocal } from "@/lib/profissoes";
import type { TemaId } from "@/lib/temas";
import type { Agendamento } from "@/types/database";
import { formatDate, formatDateTime, formatWhatsApp, getManausDateString } from "@/lib/utils";

type Cor = [number, number, number];

interface Paleta {
  fundo: Cor;
  faixa: Cor;
  linhaPar: Cor;
  borda: Cor;
  texto: Cor;
  suave: Cor;
  destaque: Cor;
  /** Letra sobre a cor de destaque */
  contraste: Cor;
  status: Record<string, Cor>;
}

const STATUS_CLARO: Record<string, Cor> = {
  Agendado: [29, 82, 150],
  Confirmado: [11, 107, 74],
  Concluído: [70, 90, 62],
  Cancelado: [179, 38, 30],
  "Não Compareceu": [164, 70, 11],
};

/** O relatório acompanha o visual escolhido; os claros também gastam menos tinta. */
const PALETAS: Record<TemaId, Paleta> = {
  classico: {
    fundo: [18, 18, 18], faixa: [28, 28, 28], linhaPar: [23, 23, 23], borda: [45, 45, 45],
    texto: [245, 245, 245], suave: [160, 160, 160], destaque: [201, 168, 76], contraste: [10, 10, 10],
    status: {
      Agendado: [96, 165, 250], Confirmado: [52, 211, 153], Concluído: [201, 168, 76],
      Cancelado: [248, 113, 113], "Não Compareceu": [251, 146, 60],
    },
  },
  argila: {
    fundo: [255, 255, 255], faixa: [230, 236, 223], linhaPar: [246, 249, 243], borda: [211, 220, 203],
    texto: [44, 58, 41], suave: [92, 107, 86], destaque: [52, 67, 47], contraste: [244, 247, 240],
    status: STATUS_CLARO,
  },
  esmalte: {
    fundo: [255, 255, 255], faixa: [253, 226, 234], linhaPar: [255, 247, 250], borda: [245, 206, 218],
    texto: [74, 10, 36], suave: [135, 70, 94], destaque: [196, 18, 63], contraste: [255, 255, 255],
    status: { ...STATUS_CLARO, Concluído: [107, 58, 158] },
  },
  serum: {
    fundo: [255, 255, 255], faixa: [223, 232, 248], linhaPar: [246, 249, 254], borda: [204, 215, 234],
    texto: [20, 38, 77], suave: [82, 101, 143], destaque: [20, 38, 77], contraste: [255, 255, 255],
    status: { ...STATUS_CLARO, Concluído: [20, 38, 77] },
  },
};

const LARGURA = 297;
const ALTURA = 210;
const MARGEM = 14;
const UTIL = LARGURA - MARGEM * 2;

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brl = (valor: number | null | undefined) =>
  valor == null ? "—" : moeda.format(valor).replace(/\u00a0/g, " ");

/**
 * A fonte padrão do PDF só tem letras latinas: emojis e símbolos sairiam como
 * caracteres quebrados, então são retirados.
 */
function limpar(texto: string | null | undefined): string {
  const limpo = (texto ?? "")
    .normalize("NFC")
    .replace(/[^\n\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, "")
    .replace(/[ \u00a0]+/g, " ")
    .trim();
  return limpo || "—";
}

export interface DadosRelatorio {
  agendamentos: Agendamento[];
  /** Nome do negócio ou, na falta dele, do profissional */
  titulo: string;
  /** Nome do profissional, quando o título é o do negócio */
  profissional?: string | null;
  profissao?: string | null;
  /** Filtro de status em uso na tela, quando houver */
  filtro?: string | null;
  tema?: TemaId;
}

export async function criarRelatorio({
  agendamentos, titulo, profissional, profissao, filtro, tema = "classico",
}: DadosRelatorio): Promise<JsPDF> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const cor = PALETAS[tema];
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const nome = limpar(titulo);

  const pintarFundo = () => {
    doc.setFillColor(...cor.fundo);
    doc.rect(0, 0, LARGURA, ALTURA, "F");
  };

  // ── Cabeçalho ─────────────────────────────────────────────────────────────
  pintarFundo();
  doc.setFillColor(...cor.faixa);
  doc.rect(0, 0, LARGURA, 32, "F");
  doc.setFillColor(...cor.destaque);
  doc.rect(0, 32, LARGURA, 0.8, "F");

  doc.circle(MARGEM + 8, 16, 8, "F");
  doc.setTextColor(...cor.contraste);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text((nome.match(/[A-Za-zÀ-ÿ0-9]/)?.[0] ?? "R").toUpperCase(), MARGEM + 8, 16, {
    align: "center",
    baseline: "middle",
  });

  doc.setTextColor(...cor.destaque);
  doc.setFontSize(17);
  const larguraTitulo = 165;
  while (doc.getFontSize() > 11 && doc.getTextWidth(nome) > larguraTitulo) {
    doc.setFontSize(doc.getFontSize() - 1);
  }
  const linhas: string[] = doc.splitTextToSize(nome, larguraTitulo);
  doc.text(linhas.length > 1 ? `${linhas[0]}…` : nome, 36, 14.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...cor.suave);
  const subtitulo = ["Relatório de agendamentos", profissional && limpar(profissional)]
    .filter(Boolean)
    .join(" — ");
  doc.text(subtitulo, 36, 21);

  const datas = agendamentos.map((a) => a.data_hora).sort();
  const primeira = formatDate(datas[0]);
  const ultima = formatDate(datas[datas.length - 1]);
  const total = agendamentos.length;
  const direita = [
    `Período: ${primeira === ultima ? primeira : `${primeira} a ${ultima}`}`,
    `${total} agendamento${total !== 1 ? "s" : ""}${filtro ? ` (${limpar(filtro)})` : ""}`,
    `Gerado em ${formatDateTime(new Date())}`,
  ];
  doc.setFontSize(8);
  direita.forEach((texto, i) => doc.text(texto, LARGURA - MARGEM, 11 + i * 5.5, { align: "right" }));

  // ── Resumo ────────────────────────────────────────────────────────────────
  const concluidos = agendamentos.filter((a) => a.status === "Concluído");
  const pendentes = agendamentos.filter((a) => a.status === "Agendado" || a.status === "Confirmado");
  const somar = (lista: Agendamento[]) => lista.reduce((s, a) => s + (a.valor_final ?? 0), 0);
  const resumo: [rotulo: string, valor: string][] = [
    ["Faturado (concluídos)", brl(somar(concluidos))],
    ["Previsto (pendentes)", brl(somar(pendentes))],
    ["Concluídos", String(concluidos.length)],
    ["Pendentes", String(pendentes.length)],
  ];
  const espaco = 4;
  const larguraCartao = (UTIL - espaco * (resumo.length - 1)) / resumo.length;
  resumo.forEach(([rotulo, valor], i) => {
    const x = MARGEM + i * (larguraCartao + espaco);
    doc.setFillColor(...cor.linhaPar);
    doc.setDrawColor(...cor.borda);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, 38, larguraCartao, 17, 2, 2, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...cor.suave);
    doc.text(rotulo, x + 4, 44);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...cor.destaque);
    doc.text(valor, x + 4, 51);
  });

  // ── Tabela ────────────────────────────────────────────────────────────────
  // Sem nenhuma observação, a coluna sai e as outras ganham o espaço
  const temObservacoes = agendamentos.some((a) => a.observacoes?.trim());
  const COLUNA_VALOR = 5;
  const COLUNA_STATUS = 7;
  // Somam UTIL (269 mm); "Local" comporta "Estabelecimento" sem quebrar
  const larguras = temObservacoes
    ? [32, 29, 28, 30, 24, 21, 22, 24, 26, 33]
    : [33, 37, 30, 42, 31, 22, 24, 24, 26];

  autoTable(doc, {
    startY: 61,
    margin: { left: MARGEM, right: MARGEM, top: MARGEM, bottom: 15 },
    head: [[
      "Data e hora", "Cliente", "WhatsApp", "Serviço", "Categoria", "Valor", "Pagamento", "Status", "Local",
      ...(temObservacoes ? ["Observações"] : []),
    ]],
    body: agendamentos.map((a) => [
      formatDateTime(a.data_hora),
      limpar(a.clientes?.nome),
      formatWhatsApp(a.clientes?.whatsapp),
      limpar(a.servicos?.nome),
      limpar(a.servicos?.categoria),
      brl(a.valor_final),
      limpar(a.forma_pagamento),
      a.status,
      rotuloLocal(a.local, profissao),
      ...(temObservacoes ? [limpar(a.observacoes)] : []),
    ]),
    theme: "plain",
    rowPageBreak: "avoid",
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: { top: 2.8, right: 2.5, bottom: 2.8, left: 2.5 },
      valign: "middle",
      textColor: cor.texto,
      lineColor: cor.borda,
      lineWidth: { bottom: 0.2 },
      overflow: "linebreak",
    },
    headStyles: { fillColor: cor.faixa, textColor: cor.destaque, fontStyle: "bold" },
    bodyStyles: { fillColor: cor.fundo },
    alternateRowStyles: { fillColor: cor.linhaPar },
    columnStyles: Object.fromEntries(larguras.map((cellWidth, i) => [i, { cellWidth }])),
    didParseCell: ({ section, column, cell }) => {
      if (column.index === COLUNA_VALOR) cell.styles.halign = "right";
      if (section === "body" && column.index === COLUNA_STATUS) {
        cell.styles.textColor = cor.status[String(cell.raw)] ?? cor.texto;
        cell.styles.fontStyle = "bold";
      }
    },
    // A primeira página já foi pintada; as demais nascem brancas
    willDrawPage: ({ pageNumber }) => {
      if (pageNumber > 1) pintarFundo();
    },
  });

  // ── Rodapé ────────────────────────────────────────────────────────────────
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFillColor(...cor.faixa);
    doc.rect(0, ALTURA - 10, LARGURA, 10, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...cor.suave);
    const rodape: string[] = doc.splitTextToSize(nome, 180);
    doc.text(`${rodape[0]} — Relatório confidencial`, MARGEM, ALTURA - 4);
    doc.text(`Página ${i} de ${paginas}`, LARGURA - MARGEM, ALTURA - 4, { align: "right" });
  }

  doc.setProperties({ title: `Relatório de agendamentos — ${nome}` });
  return doc;
}

export async function baixarRelatorio(
  dados: DadosRelatorio,
  onEtapa?: (texto: string) => void
): Promise<void> {
  onEtapa?.("Preparando...");
  await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  onEtapa?.(`Montando ${dados.agendamentos.length} linhas...`);
  // Montar trava a tela por um instante: deixa o texto aparecer antes
  await new Promise((r) => setTimeout(r, 50));
  const doc = await criarRelatorio(dados);
  const slug = dados.titulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  doc.save(`relatorio-${slug || "agendamentos"}-${getManausDateString(new Date())}.pdf`);
}
