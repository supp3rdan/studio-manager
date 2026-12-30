import { toast } from "sonner";

interface AcaoOtimista<T> {
  /** Muda a tela na hora. */
  aplicar: () => void;
  /** Volta a tela ao que era. */
  desfazer: () => void;
  salvar: () => Promise<T>;
  aoConfirmar?: (resultado: T) => void;
  erro: string;
}

/**
 * Atualiza a tela antes do servidor responder. Se falhar, desfaz e oferece
 * tentar de novo. Só para ações reversíveis: excluir e cobrar não entram aqui.
 */
export async function otimista<T>(acao: AcaoOtimista<T>): Promise<void> {
  acao.aplicar();
  try {
    const resultado = await acao.salvar();
    acao.aoConfirmar?.(resultado);
  } catch {
    acao.desfazer();
    toast.error(acao.erro, {
      description: "A mudança foi desfeita.",
      action: { label: "Tentar de novo", onClick: () => void otimista(acao) },
      duration: 8000,
    });
  }
}
