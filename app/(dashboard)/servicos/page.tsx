"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Star,
  CalendarOff,
  Clock,
  Tag,
  ToggleLeft,
  ToggleRight,
  Repeat,
  X,
  Settings,
  Timer,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CategoriasModal } from "@/components/servicos/categorias-modal";
import { ModelosModal } from "@/components/servicos/modelos-modal";
import { categoriasDoPerfil, getProfissao, suportaProfissoes } from "@/lib/profissoes";
import { usePerfil } from "@/lib/use-perfil";
import { Unha } from "@/components/tema/unha";
import { ServicoForm } from "@/components/servicos/servico-form";
import { IndisponibilidadeModal } from "@/components/servicos/indisponibilidade-modal";
import { ExpedienteConfig } from "@/components/servicos/expediente-config";
import {
  getServicos,
  deleteServico,
  togglePromocao,
  togglePromocaoTodos,
  updateDuracaoPadrao,
} from "@/lib/queries/servicos";
import {
  getIndisponibilidades,
  deleteIndisponibilidade,
} from "@/lib/queries/indisponibilidades";
import { formatCurrency, getCategoriaColor, cn, formatDate, formatTime } from "@/lib/utils";
import type { Servico, Indisponibilidade } from "@/types/database";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ErroCampo, ariaErro } from "@/components/ui/erro-campo";
import { Esqueleto } from "@/components/ui/esqueleto";
import { useOcupado } from "@/lib/use-ocupado";
import { otimista } from "@/lib/otimista";

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function ServicosPage() {
  const perfil = usePerfil();
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [categoriasOpen, setCategoriasOpen] = useState(false);
  const [modelosOpen, setModelosOpen] = useState(false);
  const [indisponibilidades, setIndisponibilidades] = useState<Indisponibilidade[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [bloqueioOpen, setBloqueioOpen] = useState(false);
  const [editingServico, setEditingServico] = useState<Servico | null>(null);
  const [duracaoPadrao, setDuracaoPadrao] = useState(30);
  const [editingDuracao, setEditingDuracao] = useState(false);
  const [duracaoInput, setDuracaoInput] = useState("30");
  const [activeTab, setActiveTab] = useState<"servicos" | "disponibilidade">("servicos");

  const { ocupado, executar } = useOcupado();

  const load = useCallback(async () => {
    try {
      const [sData, iData] = await Promise.all([
        getServicos(),
        getIndisponibilidades(),
      ]);
      setServicos(sData);
      setIndisponibilidades(iData);
      if (sData.length > 0) {
        setDuracaoPadrao(sData[0].duracao_minutos ?? 30);
      }
    } catch {
      toast.error("Erro ao carregar serviços");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    try {
      await deleteServico(id);
      // Atualiza o estado localmente de imediato (sem esperar reload da rede)
      setServicos((prev) => prev.filter((s) => s.id !== id));
      toast.success("Serviço removido com sucesso");
      // Recarrega em background para garantir consistência
      load();
    } catch {
      toast.error("Erro ao remover serviço");
    }
  };

  const handleEdit = (servico: Servico) => {
    setEditingServico(servico);
    setFormOpen(true);
  };

  const handleFormClose = () => {
    setFormOpen(false);
    setEditingServico(null);
    load();
  };

  const handleTogglePromocao = (servico: Servico) => {
    const ativa = !servico.promocao_ativa;
    const mudar = (promocao_ativa: boolean) =>
      setServicos((lista) => lista.map((s) => (s.id === servico.id ? { ...s, promocao_ativa } : s)));
    void executar(servico.id, () =>
      otimista({
        aplicar: () => mudar(ativa),
        desfazer: () => mudar(!ativa),
        salvar: () => togglePromocao(servico.id, ativa),
        aoConfirmar: () => toast.success(ativa ? "Promoção ativada ✨" : "Promoção desativada"),
        erro: "Não foi possível alterar a promoção",
      })
    );
  };

  const handleTogglePromocaoTodos = async (ativar: boolean) => {
    try {
      await togglePromocaoTodos(ativar);
      toast.success(ativar ? "Promoções ativadas para todos ✨" : "Promoções desativadas");
      load();
    } catch (err: any) {
      toast.error("Erro", { description: err?.message });
    }
  };

  const duracaoValida = Number(duracaoInput) >= 5 && Number(duracaoInput) <= 480;

  const handleSalvarDuracao = async () => {
    const valor = Number(duracaoInput);
    if (!duracaoValida) return;
    try {
      await updateDuracaoPadrao(valor);
      setDuracaoPadrao(valor);
      setEditingDuracao(false);
      toast.success("Duração padrão atualizada para todos os serviços");
      load();
    } catch (err: any) {
      toast.error("Erro", { description: err?.message });
    }
  };

  const handleDeleteBloqueio = async (id: string) => {
    try {
      await deleteIndisponibilidade(id);
      setIndisponibilidades((lista) => lista.filter((b) => b.id !== id));
      toast.success("Bloqueio removido");
    } catch {
      toast.error("Erro ao remover bloqueio");
    }
  };

  const categorias = useMemo(
    () => categoriasDoPerfil(perfil, servicos.map((s) => s.categoria)),
    [perfil, servicos]
  );
  const podePersonalizar = suportaProfissoes(perfil);
  const temModelos = podePersonalizar && getProfissao(perfil?.profissao).modelos.length > 0;

  const temPromocaoAtiva = servicos.some((s) => s.promocao_ativa);
  const temPrecoPromocional = servicos.some((s) => s.preco_promocional != null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Serviços</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Catálogo de serviços, disponibilidade e promoções
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setBloqueioOpen(true)}
            className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
          >
            <CalendarOff className="w-4 h-4" />
            Bloquear Horário
          </Button>
          {podePersonalizar && (
            <Button variant="outline" onClick={() => setCategoriasOpen(true)} className="gap-2">
              <Tag className="w-4 h-4" />
              Categorias
            </Button>
          )}
          {temModelos && (
            <Button variant="outline" onClick={() => setModelosOpen(true)} className="gap-2">
              <Sparkles className="w-4 h-4" />
              Modelos
            </Button>
          )}
          <Button onClick={() => setFormOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Novo Serviço
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface rounded-xl border border-border w-fit">
        {[
          { key: "servicos", label: "Serviços e Promoções" },
          { key: "disponibilidade", label: "Disponibilidade" },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as any)}
            className={cn(
              "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
              activeTab === key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Tab: Serviços ── */}
      {activeTab === "servicos" && (
        <>
          {/* Duração padrão global */}
          <div className="flex items-center gap-3 p-4 rounded-xl border border-border bg-surface">
            <div className="w-8 h-8 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center">
              <Timer className="w-4 h-4 text-gold" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Duração padrão dos atendimentos</p>
              <p className="text-xs text-muted-foreground">
                Aplica a todos os serviços (você pode ajustar individualmente no formulário de cada serviço)
              </p>
            </div>
            {editingDuracao ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="5"
                  max="480"
                  value={duracaoInput}
                  onChange={(e) => setDuracaoInput(e.target.value)}
                  aria-label="Duração padrão em minutos"
                  className="w-20 px-2 py-1 rounded-md border border-border bg-background text-sm text-center"
                  {...ariaErro("erro-duracao-padrao", !duracaoValida)}
                />
                <span className="text-xs text-muted-foreground">min</span>
                <Button size="sm" disabled={!duracaoValida || ocupado("duracao")} onClick={() => executar("duracao", handleSalvarDuracao)} className="h-7 px-3 text-xs">
                  {ocupado("duracao") ? "Salvando..." : "Salvar"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => { setEditingDuracao(false); setDuracaoInput(String(duracaoPadrao)); }}
                  className="h-7 px-2"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gold">{duracaoPadrao} min</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => { setEditingDuracao(true); setDuracaoInput(String(duracaoPadrao)); }}
                  className="h-7 px-2"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>

          {editingDuracao && !duracaoValida && (
            <ErroCampo id="erro-duracao-padrao">Use de 5 a 480 minutos.</ErroCampo>
          )}

          {/* Controle global de promoções */}
          {temPrecoPromocional && (
            <div className="flex items-center justify-between p-4 rounded-xl border border-gold/20 bg-gold/5">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-gold" />
                <div>
                  <p className="text-sm font-medium text-foreground">Promoções</p>
                  <p className="text-xs text-muted-foreground">
                    {temPromocaoAtiva ? "Alguma promoção está ativa" : "Nenhuma promoção ativa"}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {temPromocaoAtiva && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={ocupado("promocoes")}
                    onClick={() => executar("promocoes", () => handleTogglePromocaoTodos(false))}
                    className="h-7 px-3 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                  >
                    {ocupado("promocoes") && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Desativar todos
                  </Button>
                )}
                {!temPromocaoAtiva && (
                  <Button
                    size="sm"
                    disabled={ocupado("promocoes")}
                    onClick={() => executar("promocoes", () => handleTogglePromocaoTodos(true))}
                    className="h-7 px-3 text-xs"
                  >
                    {ocupado("promocoes") ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Star className="w-3.5 h-3.5" />}
                    Ativar todos
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Grid de serviços */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Esqueleto key={i} className="h-36 rounded-xl bg-surface border border-border" />
              ))}
            </div>
          ) : (
            categorias.map((categoria) => {
              const items = servicos.filter((s) => s.categoria === categoria);
              if (items.length === 0) return null;

              return (
                <div key={categoria} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Unha categoria={categoria} className="w-5 h-7" />
                    <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full border", getCategoriaColor(categoria))}>
                      {categoria}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {items.length} serviço{items.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {items.map((servico) => (
                      <div
                        key={servico.id}
                        aria-busy={ocupado(`remover-${servico.id}`)}
                        className={cn(
                          "group relative bg-surface border border-border rounded-xl p-4 hover:border-gold/30 transition-colors",
                          ocupado(`remover-${servico.id}`) && "opacity-50 pointer-events-none"
                        )}
                      >
                        {/* Badge de promoção */}
                        {servico.promocao_ativa && (
                          <div className="absolute top-3 right-3">
                            <span className="flex items-center gap-1 text-xs font-semibold text-gold bg-gold/10 border border-gold/20 px-2 py-0.5 rounded-full">
                              <Star className="w-3 h-3" />
                              Promo Ativa
                            </span>
                          </div>
                        )}
                        {servico.preco_promocional != null && !servico.promocao_ativa && (
                          <div className="absolute top-3 right-3">
                            <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground bg-muted/10 border border-border px-2 py-0.5 rounded-full">
                              <Star className="w-3 h-3" />
                              Promo
                            </span>
                          </div>
                        )}

                        <p className="font-medium text-foreground text-sm pr-20 leading-snug">
                          {servico.nome}
                        </p>

                        {/* Preços */}
                        <div className="mt-2 space-y-0.5">
                          {servico.promocao_ativa && servico.preco_promocional != null ? (
                            <>
                              <p className="text-xs text-muted-foreground line-through">
                                {formatCurrency(servico.preco_base)}
                              </p>
                              <p className="text-xl font-bold text-gold">
                                {formatCurrency(servico.preco_promocional)}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-xl font-bold text-gold">
                                {formatCurrency(servico.preco_base)}
                              </p>
                              {servico.preco_promocional != null && (
                                <p className="text-xs text-muted-foreground">
                                  Promo: {formatCurrency(servico.preco_promocional)} (inativa)
                                </p>
                              )}
                            </>
                          )}
                        </div>

                        {/* Duração */}
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {servico.duracao_minutos} min
                        </p>

                        {/* Actions */}
                        <div className="flex items-center gap-1 mt-3 flex-wrap">
                          {/* Toggle promoção */}
                          {servico.preco_promocional != null && (
                            <button
                              disabled={ocupado(servico.id)}
                              aria-pressed={servico.promocao_ativa}
                              onClick={() => handleTogglePromocao(servico)}
                              title={servico.promocao_ativa ? "Desativar promoção" : "Ativar promoção"}
                              className={cn(
                                "h-7 px-2 rounded-md text-xs font-medium flex items-center gap-1 transition-colors",
                                servico.promocao_ativa
                                  ? "bg-gold/15 text-gold hover:bg-gold/25"
                                  : "bg-muted/20 text-muted-foreground hover:bg-gold/10 hover:text-gold"
                              )}
                            >
                              {servico.promocao_ativa ? (
                                <ToggleRight className="w-3.5 h-3.5" />
                              ) : (
                                <ToggleLeft className="w-3.5 h-3.5" />
                              )}
                              {servico.promocao_ativa ? "Desativar" : "Promo"}
                            </button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(servico)}
                            className="h-7 px-2 text-xs"
                          >
                            <Pencil className="w-3 h-3 mr-1" />
                            Editar
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                              >
                                <Trash2 className="w-3 h-3 mr-1" />
                                Remover
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remover serviço?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  O serviço <strong className="text-foreground">{servico.nome}</strong> será
                                  permanentemente removido do catálogo.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => executar(`remover-${servico.id}`, () => handleDelete(servico.id))}>
                                  Remover
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}

          {!isLoading && servicos.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>Nenhum serviço cadastrado ainda.</p>
              <p className="text-sm mt-1">
                {temModelos
                  ? "Comece pelos modelos da sua profissão: é só marcar e pôr o preço."
                  : "Comece adicionando os serviços que você oferece."}
              </p>
              {temModelos && (
                <Button onClick={() => setModelosOpen(true)} className="mt-4 gap-2">
                  <Sparkles className="w-4 h-4" />
                  Usar modelos prontos
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {/* ── Tab: Disponibilidade ── */}
      {activeTab === "disponibilidade" && (
        <div className="space-y-4">
          <ExpedienteConfig />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Bloqueios de Horário</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Datas ou horários em que você não estará disponível para novos agendamentos.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBloqueioOpen(true)}
              className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Bloqueio
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Esqueleto key={i} className="h-14 rounded-xl bg-surface border border-border" />
              ))}
            </div>
          ) : indisponibilidades.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
              <CalendarOff className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhum bloqueio cadastrado.</p>
              <p className="text-xs mt-1">Seus clientes podem agendar qualquer horário livre dentro do seu expediente.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {indisponibilidades.map((item) => (
                <div
                  key={item.id}
                  aria-busy={ocupado(item.id)}
                  className={cn(
                    "flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface",
                    ocupado(item.id) && "opacity-50 pointer-events-none"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                      item.tipo === "dia_inteiro"
                        ? "bg-destructive/10 border border-destructive/20"
                        : "bg-orange-500/10 border border-orange-500/20"
                    )}>
                      {item.tipo === "dia_inteiro" ? (
                        <CalendarOff className="w-4 h-4 text-destructive" />
                      ) : (
                        <Clock className="w-4 h-4 text-orange-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {item.titulo || (item.tipo === "dia_inteiro" ? "Dia bloqueado" : "Horário bloqueado")}
                        </p>
                        {item.recorrente && (
                          <span className="flex items-center gap-0.5 text-[10px] font-semibold text-blue-400 bg-blue-400/10 border border-blue-400/20 px-1.5 py-0.5 rounded-full">
                            <Repeat className="w-3 h-3" />
                            {DIAS_SEMANA[item.dia_semana ?? 0]}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.recorrente ? (
                          `Toda ${DIAS_SEMANA[item.dia_semana ?? 0]}`
                        ) : (
                          <>
                            {formatDate(item.data_inicio)}
                            {item.tipo === "horario" && item.data_fim && (
                              ` · ${formatTime(item.data_inicio)} – ${formatTime(item.data_fim)}`
                            )}
                          </>
                        )}
                        {item.tipo === "horario" && item.recorrente && item.data_fim && (
                          ` · ${formatTime(item.data_inicio)} – ${formatTime(item.data_fim)}`
                        )}
                      </p>
                    </div>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive">
                        <X className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remover bloqueio?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Este horário voltará a ficar disponível para agendamentos.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => executar(item.id, () => handleDeleteBloqueio(item.id))}>
                          Remover
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <ServicoForm
        open={formOpen}
        onClose={handleFormClose}
        servico={editingServico}
        categorias={categorias}
        profissao={perfil?.profissao}
      />
      {perfil && podePersonalizar && (
        <>
          <CategoriasModal
            open={categoriasOpen}
            onClose={() => setCategoriasOpen(false)}
            perfil={perfil}
            servicos={servicos}
            onRenomeada={load}
          />
          <ModelosModal
            open={modelosOpen}
            onClose={() => setModelosOpen(false)}
            perfil={perfil}
            servicos={servicos}
            onCriados={load}
          />
        </>
      )}
      <IndisponibilidadeModal
        open={bloqueioOpen}
        onClose={() => { setBloqueioOpen(false); load(); }}
      />
    </div>
  );
}
