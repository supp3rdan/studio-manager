"use client";

import { AvatarProfissional } from "@/components/tema/avatar-profissional";
import { Unha } from "@/components/tema/unha";
import { Logo } from "@/components/tema/logo";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Phone,
  CheckCircle2,
  Calendar,
  Search,
  Tag,
  ArrowRight,
  Clock,
  User,
  UserPlus,
  LogIn,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  getProfissionalByCodigo,
  getServicosDoProfissional,
} from "@/lib/queries/perfis";
import { createClient } from "@/lib/supabase/client";
import {
  formatCurrency,
  formatWhatsApp,
  getWhatsAppUrl,
  getCategoriaColor,
  cn,
} from "@/lib/utils";
import { AgendamentoModal } from "@/components/publico/agendamento-modal";
import { categoriasDoPerfil, nomeProfissao } from "@/lib/profissoes";
import type { Perfil, Servico } from "@/types/database";
import { EsqueletoPerfilPublico, EsqueletoServicosPublicos } from "@/components/ui/esqueleto";

function PaginaPublicaContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const code = (params?.code as string) || "";
  const servicoIdUrl = searchParams.get("servico");

  const [profissional, setProfissional] = useState<Perfil | null>(null);
  const [servicos, setServicos] = useState<Servico[] | null>(null);
  const [falhou, setFalhou] = useState<"perfil" | "servicos" | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [categoriaAtiva, setCategoriaAtiva] = useState<string | null>(null);
  const [selectedServico, setSelectedServico] = useState<Servico | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingServico, setPendingServico] = useState<Servico | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUser(user);
    });
  }, [supabase]);

  useEffect(() => {
    if (!code) {
      setIsLoading(false);
      return;
    }

    let atual = true;
    setIsLoading(true);
    setFalhou(null);
    (async () => {
      let etapa: "perfil" | "servicos" = "perfil";
      try {
        const prof = await getProfissionalByCodigo(code);
        if (!atual) return;
        setProfissional(prof);
        // Mostra o profissional já; os serviços chegam em seguida
        setIsLoading(false);
        if (!prof) return;
        etapa = "servicos";
        const servs = await getServicosDoProfissional(prof.id);
        if (atual) setServicos(servs);
      } catch (err) {
        console.error(err);
        if (atual) setFalhou(etapa);
      } finally {
        if (atual) setIsLoading(false);
      }
    })();
    return () => {
      atual = false;
    };
  }, [code, tentativa]);

  // Se o usuário veio de um login/cadastro com parâmetro ?servico=... e já está logado
  useEffect(() => {
    if (currentUser && servicoIdUrl && servicos && !modalOpen) {
      const match = servicos.find((s) => s.id === servicoIdUrl);
      if (match) {
        setSelectedServico(match);
        setModalOpen(true);
      }
    }
  }, [currentUser, servicoIdUrl, servicos, modalOpen]);

  // Só categorias com serviço, na ordem que o profissional definiu
  const categoriasUsadas = (servicos ?? []).map((s) => s.categoria);
  const categorias = categoriasDoPerfil(profissional, categoriasUsadas).filter((c) =>
    categoriasUsadas.includes(c)
  );
  const profissao = nomeProfissao(profissional);

  const servicosFiltrados = (servicos ?? []).filter(
    (s) => categoriaAtiva === null || s.categoria === categoriaAtiva
  );

  const handleOpenAgendamento = (s: Servico) => {
    if (!currentUser) {
      setPendingServico(s);
      setAuthModalOpen(true);
      return;
    }
    setSelectedServico(s);
    setModalOpen(true);
  };

  const handleIrParaLogin = () => {
    const returnUrl = pendingServico
      ? `/p/${code}?servico=${pendingServico.id}`
      : `/p/${code}`;
    router.push(`/login?next=${encodeURIComponent(returnUrl)}&msg=agendar`);
  };

  const handleIrParaCadastro = () => {
    const returnUrl = pendingServico
      ? `/p/${code}?servico=${pendingServico.id}`
      : `/p/${code}`;
    router.push(`/register?tipo=cliente&next=${encodeURIComponent(returnUrl)}&msg=agendar`);
  };

  if (isLoading) return <EsqueletoPerfilPublico />;

  if (falhou === "perfil") {
    return (
      <div role="alert" className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-sm text-muted-foreground">Não foi possível carregar esta página. Confira sua internet.</p>
        <Button onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</Button>
      </div>
    );
  }

  if (!profissional) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4">
          <Search className="w-8 h-8 text-amber-400" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">
          Profissional não encontrado
        </h2>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          Não localizamos nenhum profissional com o código{" "}
          <strong className="text-foreground">#{code}</strong>. Verifique o número digitado e tente novamente.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Link
            href="/buscar"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-gold hover:bg-gold-light text-gold-contraste transition-all"
          >
            <Search className="w-4 h-4" />
            Digitar outro código
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl font-semibold text-sm border border-border text-foreground hover:bg-realce/5 transition-all"
          >
            Página Inicial
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top Bar ── */}
      <header className="border-b border-border bg-surface/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gold/15 border border-gold/30 novo:bg-transparent novo:border-transparent flex items-center justify-center">
              <Logo className="w-4 h-4 text-gold" />
            </div>
            <span className="font-bold text-sm text-foreground">
              Studio Manager
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {currentUser ? (
              <Link
                href="/cliente/agendamentos"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gold/10 border border-gold/25 text-gold hover:bg-gold/20 transition-all"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Meus Agendamentos</span>
              </Link>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href={`/login?next=${encodeURIComponent(`/p/${code}`)}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-realce/5 transition-all"
                >
                  Entrar
                </Link>
                <Link
                  href={`/register?tipo=cliente&next=${encodeURIComponent(`/p/${code}`)}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gold hover:bg-gold-light text-gold-contraste transition-all"
                >
                  Cadastre-se
                </Link>
              </div>
            )}
            <Link
              href="/buscar"
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-realce/5 transition-all"
              title="Buscar outro código"
            >
              <Search className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-8">
        {/* Profile Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-surface painel-marca border border-border shadow-xl novo:shadow-none relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gold/5 rounded-full blur-3xl pointer-events-none novo:hidden" />

          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <AvatarProfissional grande nome={profissional.nome_studio || profissional.nome} />

              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                    {profissional.nome_studio || profissional.nome}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    Verificado
                  </span>
                </div>

                {profissao && <p className="text-sm font-medium text-gold">{profissao}</p>}
                {profissional.nome_studio && (
                  <p className="text-sm text-muted-foreground">
                    Profissional: <span className="text-foreground">{profissional.nome}</span>
                  </p>
                )}

                <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-gold bg-gold/10 px-2.5 py-0.5 rounded-md border border-gold/20">
                    #{profissional.codigo_profissional}
                  </span>
                  {servicos && (
                    <span>{servicos.length} {servicos.length === 1 ? "serviço cadastrado" : "serviços cadastrados"}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Direct WhatsApp Contact Button */}
            {profissional.whatsapp && (
              <a
                href={getWhatsAppUrl(profissional.whatsapp) ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-xs sm:text-sm bg-emerald-500 hover:bg-emerald-600 text-black transition-all shadow-lg shadow-emerald-500/20"
              >
                <Phone className="w-4 h-4" />
                Conversar no WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* Categories Tab Navigation */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">
              Catálogo de Serviços
            </h2>
            {servicos && (
              <span className="text-xs text-muted-foreground">
                {servicosFiltrados.length} {servicosFiltrados.length !== 1 ? "disponíveis" : "disponível"}
              </span>
            )}
          </div>

          {servicos === null ? (
            falhou ? (
              <div role="alert" className="p-8 text-center rounded-2xl border border-border bg-surface space-y-3 text-sm">
                <p>Não foi possível carregar os serviços.</p>
                <Button variant="outline" size="sm" onClick={() => setTentativa((n) => n + 1)}>
                  Tentar de novo
                </Button>
              </div>
            ) : (
              <EsqueletoServicosPublicos />
            )
          ) : (
          <>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {[null, ...categorias].map((cat) => (
              <button
                key={cat ?? ""}
                onClick={() => setCategoriaAtiva(cat)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-150 border",
                  categoriaAtiva === cat
                    ? "bg-gold text-gold-contraste font-semibold border-gold shadow-md shadow-gold/20"
                    : "bg-surface border-border text-muted-foreground hover:text-foreground hover:bg-realce/5"
                )}
              >
                {cat ?? "Todos"}
              </button>
            ))}
          </div>

          {/* Service Cards Grid */}
          {servicosFiltrados.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-border bg-surface text-muted-foreground">
              <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
              Nenhum serviço encontrado nesta categoria.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {servicosFiltrados.map((s) => (
                <Card
                  key={s.id}
                  className="bg-surface border-border hover:border-gold/40 transition-all flex flex-col justify-between"
                >
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <Unha categoria={s.categoria} className="w-9 h-[52px]" />
                      <div className="space-y-1 esmalte:flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={cn(
                              "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                              getCategoriaColor(s.categoria)
                            )}
                          >
                            {s.categoria}
                          </span>
                          {s.tipo === "Promoção" && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/25 text-red-400">
                              <Tag className="w-3 h-3" />
                              Promoção
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-base text-foreground">
                          {s.nome}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        {s.promocao_ativa && s.preco_promocional != null ? (
                          <>
                            <p className="text-xs text-muted-foreground line-through">
                              {formatCurrency(s.preco_base)}
                            </p>
                            <p className="text-lg font-bold text-gold">
                              {formatCurrency(s.preco_promocional)}
                            </p>
                          </>
                        ) : (
                          <span className="text-lg font-bold text-gold">
                            {formatCurrency(s.preco_base)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {s.duracao_minutos ?? 30} min
                      </span>

                      <Button
                        size="sm"
                        onClick={() => handleOpenAgendamento(s)}
                        className="h-9 px-4 text-xs font-semibold gap-1.5 shadow-md shadow-gold/20"
                      >
                        Agendar Horário
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          </>
          )}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-surface/50 py-6 text-center text-xs text-muted-foreground mt-auto">
        <p>Studio Manager · Plataforma de Gestão e Agendamentos</p>
      </footer>

      {/* ── Modal de Requisito de Autenticação ── */}
      <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gold/15 border border-gold/30 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-gold" />
              </div>
              <div>
                <DialogTitle>Cadastro e Login Obrigatórios</DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  Para agendar um horário, você precisa se cadastrar como cliente e estar logado(a).
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {pendingServico && (
            <div className="p-3.5 rounded-xl bg-surface border border-border my-2">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                Serviço selecionado
              </span>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {pendingServico.nome}
              </p>
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5 pt-1.5 border-t border-border">
                <span>Duração: {pendingServico.duracao_minutos ?? 30} min</span>
                <span className="font-bold text-gold">
                  {formatCurrency(
                    pendingServico.promocao_ativa && pendingServico.preco_promocional != null
                      ? pendingServico.preco_promocional
                      : pendingServico.preco_base
                  )}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <Button
              onClick={handleIrParaCadastro}
              className="w-full gap-2 py-5 font-semibold text-sm shadow-lg shadow-gold/20"
            >
              <UserPlus className="w-4 h-4" />
              Criar Cadastro de Cliente
            </Button>

            <Button
              variant="outline"
              onClick={handleIrParaLogin}
              className="w-full gap-2 py-5 border-border hover:bg-realce/5 text-sm"
            >
              <LogIn className="w-4 h-4" />
              Já tenho conta (Fazer Login)
            </Button>
          </div>

          <DialogFooter className="pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAuthModalOpen(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cancelar e continuar visualizando
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Modal de Agendamento ── */}
      <AgendamentoModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedServico(null);
        }}
        servico={selectedServico}
        profissional={profissional}
      />
    </div>
  );
}

export default function PaginaPublicaProfissional() {
  return (
    <Suspense
      fallback={<EsqueletoPerfilPublico />}
    >
      <PaginaPublicaContent />
    </Suspense>
  );
}
