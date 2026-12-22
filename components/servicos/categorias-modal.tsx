"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { renomearCategoria, updatePerfilAtual } from "@/lib/queries/perfis";
import {
  MAX_CATEGORIAS, MAX_NOME_CATEGORIA, PROFISSOES, categoriasDoPerfil, getProfissao,
  normalizarCategoria, unirCategorias,
} from "@/lib/profissoes";
import { publicarPerfil } from "@/lib/use-perfil";
import type { Perfil, Servico } from "@/types/database";

interface CategoriasModalProps {
  open: boolean;
  onClose: () => void;
  perfil: Perfil;
  servicos: Servico[];
  /** Chamado após renomear, pois os serviços também mudam. */
  onRenomeada: () => void;
}

const igual = (a: string, b: string) =>
  a.toLocaleLowerCase("pt-BR") === b.toLocaleLowerCase("pt-BR");

export function CategoriasModal({ open, onClose, perfil, servicos, onRenomeada }: CategoriasModalProps) {
  const [nova, setNova] = useState("");
  const [editando, setEditando] = useState<string | null>(null);
  const [nomeEditado, setNomeEditado] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [sugestoesDe, setSugestoesDe] = useState(getProfissao(perfil.profissao).id);

  useEffect(() => {
    if (open) {
      setNova("");
      setEditando(null);
      setSugestoesDe(getProfissao(perfil.profissao).id);
    }
  }, [open, perfil.profissao]);

  const categorias = categoriasDoPerfil(perfil, servicos.map((s) => s.categoria));
  const existe = (nome: string) => categorias.some((c) => igual(c, nome));
  const sugestoes = Object.keys(getProfissao(sugestoesDe).categorias).filter((c) => !existe(c));

  const executar = async (acao: () => Promise<void>) => {
    setSalvando(true);
    try {
      await acao();
    } catch (err) {
      toast.error("Não foi possível salvar a categoria", { description: (err as Error)?.message });
    } finally {
      setSalvando(false);
    }
  };

  const salvarLista = async (lista: string[]) => publicarPerfil(await updatePerfilAtual({ categorias: lista }));

  const adicionar = (valor: string) => {
    const nome = normalizarCategoria(valor);
    if (!nome) return;
    if (existe(nome)) {
      toast.error("Essa categoria já existe");
      return;
    }
    if (categorias.length >= MAX_CATEGORIAS) {
      toast.error(`O limite é de ${MAX_CATEGORIAS} categorias`);
      return;
    }
    executar(async () => {
      await salvarLista(unirCategorias(categorias, [nome]));
      setNova("");
    });
  };

  const renomear = (de: string) => {
    const para = normalizarCategoria(nomeEditado);
    if (!para || para === de) {
      setEditando(null);
      return;
    }
    if (categorias.some((c) => c !== de && igual(c, para))) {
      toast.error("Já existe uma categoria com esse nome");
      return;
    }
    executar(async () => {
      const lista = categorias.map((c) => (c === de ? para : c));
      await renomearCategoria(de, para, lista);
      publicarPerfil({ ...perfil, categorias: lista });
      setEditando(null);
      onRenomeada();
      toast.success("Categoria renomeada");
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Categorias de serviço</DialogTitle>
          <DialogDescription>
            Organizam seu catálogo e aparecem como filtros na sua página.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-1.5" aria-label="Suas categorias">
          {categorias.map((cat) => {
            const emUso = servicos.filter((s) => s.categoria === cat).length;
            return (
              <li key={cat} className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 min-h-[44px]">
                {editando === cat ? (
                  <>
                    <Input
                      autoFocus
                      aria-label={`Novo nome de ${cat}`}
                      value={nomeEditado}
                      maxLength={MAX_NOME_CATEGORIA}
                      onChange={(e) => setNomeEditado(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && renomear(cat)}
                      className="h-8 flex-1"
                    />
                    <Button size="sm" variant="ghost" aria-label="Salvar nome" disabled={salvando} onClick={() => renomear(cat)} className="h-8 w-8 p-0">
                      <Check className="w-4 h-4 text-emerald-400" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Cancelar" onClick={() => setEditando(null)} className="h-8 w-8 p-0">
                      <X className="w-4 h-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 min-w-0 truncate text-sm">{cat}</span>
                    {emUso > 0 && (
                      <span className="text-xs text-muted-foreground shrink-0">
                        {emUso} serviço{emUso !== 1 ? "s" : ""}
                      </span>
                    )}
                    <Button
                      size="sm" variant="ghost" aria-label={`Renomear ${cat}`} disabled={salvando}
                      onClick={() => { setEditando(cat); setNomeEditado(cat); }}
                      className="h-8 w-8 p-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    {emUso === 0 && categorias.length > 1 && (
                      <Button
                        size="sm" variant="ghost" aria-label={`Remover ${cat}`} disabled={salvando}
                        onClick={() => executar(() => salvarLista(categorias.filter((c) => c !== cat)))}
                        className="h-8 w-8 p-0 hover:text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">
          Para remover uma categoria, mude antes os serviços dela para outra.
        </p>

        <form
          onSubmit={(e) => { e.preventDefault(); adicionar(nova); }}
          className="space-y-1.5 pt-2 border-t border-border"
        >
          <Label htmlFor="nova-categoria">Adicionar categoria</Label>
          <div className="flex gap-2">
            <Input
              id="nova-categoria" value={nova} maxLength={MAX_NOME_CATEGORIA}
              onChange={(e) => setNova(e.target.value)} placeholder="Nome da categoria"
            />
            <Button type="submit" disabled={salvando || !nova.trim()}>
              {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Adicionar
            </Button>
          </div>
        </form>

        <div className="space-y-2">
          <Label htmlFor="sugestoes-de">Sugestões por profissão</Label>
          <select
            id="sugestoes-de" value={sugestoesDe} onChange={(e) => setSugestoesDe(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm"
          >
            {PROFISSOES.filter((p) => p.id !== "outro").map((p) => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            {sugestoes.map((c) => (
              <button
                key={c} type="button" disabled={salvando} onClick={() => adicionar(c)}
                className="px-3 py-1.5 rounded-full border border-border text-xs text-muted-foreground hover:text-foreground hover:border-[#C9A84C]/40 disabled:opacity-50"
              >
                + {c}
              </button>
            ))}
            {sugestoes.length === 0 && (
              <p className="text-xs text-muted-foreground">Você já tem todas as categorias sugeridas.</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
