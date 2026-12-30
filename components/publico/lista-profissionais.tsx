"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { AvatarProfissional } from "@/components/tema/avatar-profissional";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { listarProfissionais, type ProfissionalLista } from "@/lib/queries/perfis";
import { getProfissao, nomeProfissao } from "@/lib/profissoes";
import { cn } from "@/lib/utils";
import { Carregando, Esqueleto } from "@/components/ui/esqueleto";

/** Minúsculas e sem acento: "cilios" encontra "Cílios". */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const textoDeBusca = (p: ProfissionalLista) =>
  normalizar([p.nome, p.nome_studio, nomeProfissao(p), ...p.categorias].filter(Boolean).join(" "));

export function ListaProfissionais() {
  const [profissionais, setProfissionais] = useState<ProfissionalLista[]>([]);
  const [estado, setEstado] = useState<"carregando" | "pronta" | "erro" | "indisponivel">("carregando");
  const [tentativa, setTentativa] = useState(0);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<string | null>(null);

  useEffect(() => {
    let atual = true;
    setEstado("carregando");
    listarProfissionais()
      .then((lista) => {
        if (!atual) return;
        setProfissionais(lista ?? []);
        setEstado(lista ? "pronta" : "indisponivel");
      })
      .catch(() => atual && setEstado("erro"));
    return () => {
      atual = false;
    };
  }, [tentativa]);

  if (estado === "indisponivel") return null;

  // getProfissao trata cadastros antigos (sem profissão) como cílios e sobrancelhas
  const profissoes = Array.from(
    new Map(profissionais.map((p) => [getProfissao(p.profissao).id, getProfissao(p.profissao).nome]))
  );
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);
  const visiveis = profissionais.filter((p) => {
    if (filtro && getProfissao(p.profissao).id !== filtro) return false;
    const texto = textoDeBusca(p);
    return palavras.every((palavra) => texto.includes(palavra));
  });

  return (
    <section className="space-y-4" aria-labelledby="titulo-profissionais">
      <h2 id="titulo-profissionais" className="text-lg font-bold text-foreground">
        Profissionais cadastrados
      </h2>

      {estado === "carregando" && (
        <Carregando texto="Carregando profissionais" className="space-y-2">
          <Esqueleto className="h-10 rounded-lg mb-4" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
              <Esqueleto className="w-10 h-10 novo:w-12 novo:h-12 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <Esqueleto className="h-4 w-2/5" />
                <Esqueleto className="h-3 w-3/5" />
                <Esqueleto className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </Carregando>
      )}

      {estado === "erro" && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-sm">
          <span>Não foi possível carregar a lista.</span>
          <Button size="sm" variant="outline" onClick={() => setTentativa((n) => n + 1)}>
            Tentar de novo
          </Button>
        </div>
      )}

      {estado === "pronta" && profissionais.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Ainda não há profissionais na lista.
        </p>
      )}

      {estado === "pronta" && profissionais.length > 0 && (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Buscar por nome, profissão ou serviço"
              placeholder="Nome, profissão ou serviço"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="pl-9 bg-surface"
            />
          </div>

          {profissoes.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label="Filtrar por profissão">
              {[[null, "Todos"] as const, ...profissoes].map(([id, nome]) => (
                <button
                  key={id ?? ""}
                  type="button"
                  aria-pressed={filtro === id}
                  onClick={() => setFiltro(id)}
                  className={cn(
                    "px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition-colors",
                    filtro === id
                      ? "bg-gold border-gold text-gold-contraste"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {nome}
                </button>
              ))}
            </div>
          )}

          {visiveis.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nenhum profissional encontrado. Tente outro nome ou serviço.
            </p>
          ) : (
            <ul className="space-y-2">
              {visiveis.map((p) => {
                const profissao = nomeProfissao(p);
                const extras = p.categorias.length - 3;
                return (
                  <li key={p.codigo_profissional}>
                    <Link
                      href={`/p/${p.codigo_profissional}`}
                      className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 hover:border-gold/40 transition-colors"
                    >
                      <AvatarProfissional nome={p.nome_studio || p.nome} />
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold text-sm text-foreground truncate">
                          {p.nome_studio || p.nome}
                        </span>
                        {(profissao || p.nome_studio) && (
                          <span className="block text-xs text-gold truncate">
                            {[profissao, p.nome_studio && p.nome].filter(Boolean).join(" · ")}
                          </span>
                        )}
                        <span className="block text-xs text-muted-foreground mt-0.5">
                          {p.categorias.slice(0, 3).join(", ")}
                          {extras > 0 && ` e mais ${extras}`}
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
