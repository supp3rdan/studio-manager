"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createServicos } from "@/lib/queries/servicos";
import { categoriasDoPerfil, getProfissao, unirCategorias } from "@/lib/profissoes";
import { updatePerfilAtual } from "@/lib/queries/perfis";
import { publicarPerfil } from "@/lib/use-perfil";
import { cn } from "@/lib/utils";
import type { Perfil, Servico } from "@/types/database";

interface Item {
  nome: string;
  categoria: string;
  duracao: string;
  preco: string;
  marcado: boolean;
}

interface ModelosModalProps {
  open: boolean;
  onClose: () => void;
  perfil: Perfil;
  servicos: Servico[];
  onCriados: () => void;
}

/** Cadastro em lote a partir dos serviços mais comuns da profissão. */
export function ModelosModal({ open, onClose, perfil, servicos, onCriados }: ModelosModalProps) {
  const [itens, setItens] = useState<Item[]>([]);
  const [salvando, setSalvando] = useState(false);
  const profissao = useMemo(() => getProfissao(perfil.profissao), [perfil.profissao]);

  useEffect(() => {
    if (!open) return;
    const existentes = new Set(servicos.map((s) => s.nome.toLocaleLowerCase("pt-BR")));
    setItens(
      profissao.modelos
        .filter(([nome]) => !existentes.has(nome.toLocaleLowerCase("pt-BR")))
        .map(([nome, categoria, duracao]) => ({
          nome, categoria, duracao: String(duracao), preco: "", marcado: false,
        }))
    );
    // só ao abrir: recarregar os serviços não pode apagar o que foi digitado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, profissao]);

  const alterar = (i: number, patch: Partial<Item>) =>
    setItens((prev) => prev.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const marcados = itens.filter((i) => i.marcado);

  const salvar = async () => {
    const semPreco = marcados.find((i) => !(Number(i.preco) > 0));
    if (semPreco) {
      toast.error(`Informe o preço de "${semPreco.nome}"`);
      return;
    }
    const duracaoInvalida = marcados.find((i) => {
      const d = Number(i.duracao);
      return !Number.isInteger(d) || d < 5 || d > 480;
    });
    if (duracaoInvalida) {
      toast.error(`Duração de "${duracaoInvalida.nome}": use de 5 a 480 minutos`);
      return;
    }
    setSalvando(true);
    try {
      await createServicos(
        marcados.map((i) => ({
          nome: i.nome, categoria: i.categoria, preco_base: Number(i.preco),
          duracao_minutos: Number(i.duracao), preco_promocional: null,
          promocao_ativa: false, tipo: "Tabela Padrão", ativo: true,
        }))
      );
      toast.success(
        marcados.length === 1 ? "1 serviço cadastrado ✓" : `${marcados.length} serviços cadastrados ✓`
      );
      onCriados();
      onClose();
      // Lista personalizada: inclui as categorias novas (falhar aqui não perde nada)
      if (perfil.categorias) {
        const lista = unirCategorias(categoriasDoPerfil(perfil), marcados.map((i) => i.categoria));
        if (lista.length > perfil.categorias.length) {
          updatePerfilAtual({ categorias: lista }).then(publicarPerfil).catch(() => {});
        }
      }
    } catch (err) {
      toast.error("Erro ao cadastrar serviços", { description: (err as Error)?.message });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modelos de serviços</DialogTitle>
          <DialogDescription>
            Marque o que você oferece e informe seu preço. Dá para editar tudo depois.
          </DialogDescription>
        </DialogHeader>
        {itens.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Você já cadastrou todos os modelos de {profissao.nome}.
          </p>
        ) : (
          <ul className="space-y-2">
            {itens.map((item, i) => (
              <li
                key={item.nome}
                className={cn("rounded-lg border p-3", item.marcado ? "border-[#C9A84C]/50 bg-[#C9A84C]/5" : "border-border")}
              >
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox" checked={item.marcado}
                    onChange={(e) => alterar(i, { marcado: e.target.checked })}
                    className="h-4 w-4 accent-[#C9A84C]"
                  />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium">{item.nome}</span>
                    <span className="block text-xs text-muted-foreground">
                      {item.categoria} · {item.duracao} min
                    </span>
                  </span>
                </label>
                {item.marcado && (
                  <div className="grid grid-cols-2 gap-2 mt-2 pl-7">
                    <label className="text-xs text-muted-foreground space-y-1">
                      <span>Preço (R$)</span>
                      <Input
                        type="number" inputMode="decimal" min="0" step="0.01" placeholder="0,00"
                        aria-label={`Preço de ${item.nome}`}
                        value={item.preco} onChange={(e) => alterar(i, { preco: e.target.value })}
                      />
                    </label>
                    <label className="text-xs text-muted-foreground space-y-1">
                      <span>Duração (min)</span>
                      <Input
                        type="number" inputMode="numeric" min="5" max="480" step="5"
                        aria-label={`Duração de ${item.nome}`}
                        value={item.duracao} onChange={(e) => alterar(i, { duracao: e.target.value })}
                      />
                    </label>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <DialogFooter className="gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button type="button" onClick={salvar} disabled={salvando || marcados.length === 0}>
            {salvando && <Loader2 className="w-4 h-4 animate-spin" />}
            Cadastrar{marcados.length > 0 ? ` (${marcados.length})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
