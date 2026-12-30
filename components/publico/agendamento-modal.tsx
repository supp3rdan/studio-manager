"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Loader2,
  CalendarIcon,
  Clock,
  Sparkles,
  CheckCircle,
  Phone,
  Tag,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency, getWhatsAppUrl, cn, toManausISO, formatTime, getManausDateString } from "@/lib/utils";
import { PaymentSelector } from "@/components/ui/payment-selector";
import { getProfissao } from "@/lib/profissoes";
import type { Perfil, Servico } from "@/types/database";
import { CampoTelefone } from "@/components/ui/campo-telefone";
import { mascararTelefone, normalizarTelefone, telefoneValido } from "@/lib/formatos";
import { ErroCampo, ariaErro } from "@/components/ui/erro-campo";
import { Espera } from "@/components/ui/espera";
import { GradeHorarios } from "@/components/agendamentos/grade-horarios";
import { useHorarios } from "@/lib/use-horarios";
import { Expansivel } from "@/components/ui/expansivel";
import { getHorariosDisponiveis } from "@/lib/queries/indisponibilidades";
import { guardarUltimoPagamento, lerUltimoPagamento } from "@/lib/ultimo-pagamento";

const schema = z.object({
  data: z.string().min(1, "Selecione a data"),
  slot: z.string().min(1, "Selecione um horário disponível"),
  local: z.enum(["Studio", "Domicílio"]),
  forma_pagamento: z.string().optional().nullable(),
  cliente_nome: z.string().min(2, "Informe seu nome"),
  cliente_whatsapp: z.string().refine(telefoneValido, "Informe seu WhatsApp com DDD"),
  cliente_email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  endereco: z.string().max(200, "Use até 200 caracteres").optional(),
  observacoes: z.string().max(750, "Use até 750 caracteres").optional().nullable(),
});

type FormData = z.infer<typeof schema>;

interface AgendamentoModalProps {
  open: boolean;
  onClose: () => void;
  servico: Servico | null;
  profissional: Perfil;
  onSuccess?: () => void;
}

export function AgendamentoModal({
  open,
  onClose,
  servico,
  profissional,
  onSuccess,
}: AgendamentoModalProps) {
  const profissao = getProfissao(profissional.profissao);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [agendamentoCriado, setAgendamentoCriado] = useState<any>(null);
  const [clienteUserId, setClienteUserId] = useState<string | null>(null);
  const [dadosCarregados, setDadosCarregados] = useState(false);
  const [procurandoDia, setProcurandoDia] = useState(false);
  const [tentativas, setTentativas] = useState(0);

  const supabase = createClient();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      data: "",
      slot: "",
      local: "Studio",
      forma_pagamento: "Pix",
      cliente_nome: "",
      cliente_whatsapp: "",
      cliente_email: "",
      observacoes: "",
    },
  });

  // Pre-fill if current user is logged in
  useEffect(() => {
    if (open) {
      setIsSuccess(false);
      setAgendamentoCriado(null);
      setTentativas(0);
      setValue("forma_pagamento", lerUltimoPagamento());

      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (user) {
          setClienteUserId(user.id);
          const { data: perfil } = await supabase
            .from("perfis")
            .select("nome, whatsapp, email")
            .eq("id", user.id)
            .maybeSingle();

          if (perfil) {
            setValue("cliente_nome", perfil.nome || "");
            setValue("cliente_whatsapp", mascararTelefone(perfil.whatsapp));
            setValue("cliente_email", perfil.email || user.email || "");
          } else {
            setValue("cliente_email", user.email || "");
          }
        }
      }).finally(() => setDadosCarregados(true));
    }
  }, [open, supabase, setValue]);

  // Já abre no primeiro dia com vaga desta semana; a pessoa pode trocar quando quiser
  const servicoId = servico?.id;
  const duracao = servico?.duracao_minutos ?? 30;
  useEffect(() => {
    if (!open || !servicoId) return;
    let atual = true;
    const procurar = async () => {
      for (let i = 0; i < 7; i++) {
        const dia = getManausDateString(new Date(Date.now() + i * 86_400_000));
        const livres = await getHorariosDisponiveis(profissional.id, dia, duracao);
        if (!atual || getValues("data")) return;
        if (livres.length > 0) {
          setValue("data", dia);
          return;
        }
      }
    };
    setProcurandoDia(true);
    procurar()
      .catch(() => {}) // sem sugestão: a pessoa escolhe a data
      .finally(() => atual && setProcurandoDia(false));
    return () => {
      atual = false;
    };
  }, [open, servicoId, duracao, profissional.id, getValues, setValue]);

  const watchedData = watch("data");
  const watchedSlot = watch("slot");

  const horarios = useHorarios(
    open ? profissional.id : undefined,
    watchedData,
    duracao
  );

  // Trocar o dia descarta o horário escolhido
  useEffect(() => setValue("slot", ""), [watchedData, setValue]);

  const [entrandoEspera, setEntrandoEspera] = useState(false);
  const [entrouEspera, setEntrouEspera] = useState<{ data: string; posicao?: number } | null>(null);

  const entrarListaEspera = async () => {
    if (!servico || !watchedData) return;
    if (!clienteUserId) {
      toast.error("Faça login como cliente para entrar na lista de espera.");
      return;
    }
    setEntrandoEspera(true);
    try {
      const { data, error } = await supabase.rpc("entrar_lista_espera", {
        p_codigo_profissional: profissional.codigo_profissional,
        p_servico_id: servico.id,
        p_data: watchedData,
      });
      if (error) throw error;
      const posicao = (data as { posicao?: number } | null)?.posicao;
      setEntrouEspera({ data: watchedData, posicao });
      toast.success(
        posicao && posicao > 1
          ? `Você entrou na lista de espera (${posicao}º lugar).`
          : "Você entrou na lista de espera!"
      );
    } catch (err) {
      toast.error((err as Error)?.message || "Não foi possível entrar na lista de espera.");
    } finally {
      setEntrandoEspera(false);
    }
  };

  const precoFinal = servico?.promocao_ativa && servico.preco_promocional != null
    ? servico.preco_promocional
    : servico?.preco_base ?? 0;

  const onSubmit = async (data: FormData) => {
    if (!servico) return;

    if (!clienteUserId) {
      toast.error("Você precisa se cadastrar como cliente e estar logado(a) para agendar.");
      return;
    }

    try {
      // Extrai horário "HH:mm" (seja slot formato direto "HH:mm" ou ISO)
      const horaStr = data.slot.length === 5 ? data.slot : formatTime(data.slot);
      const dataHoraIso = toManausISO(data.data, horaStr);

      const response = await fetch("/api/agendamentos/publico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo_profissional: profissional.codigo_profissional,
          servico_id: servico.id,
          data_hora: dataHoraIso,
          local: data.local,
          forma_pagamento: data.forma_pagamento,
          cliente_nome: data.cliente_nome,
          cliente_whatsapp: normalizarTelefone(data.cliente_whatsapp),
          cliente_email: data.cliente_email || null,
          cliente_user_id: clienteUserId,
          observacoes:
            [
              data.local === "Domicílio" && data.endereco?.trim() && `Endereço: ${data.endereco.trim()}`,
              data.observacoes?.trim(),
            ]
              .filter(Boolean)
              .join("\n") || null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Falha ao salvar agendamento");
      }

      setAgendamentoCriado(result.agendamento);
      setIsSuccess(true);
      guardarUltimoPagamento(data.forma_pagamento);
      toast.success("Agendamento confirmado com sucesso! ✨");
      if (onSuccess) onSuccess();
    } catch (err: any) {
      toast.error(err?.message || "Erro ao solicitar agendamento");
    }
  };

  const handleClose = () => {
    reset();
    setDadosCarregados(false);
    setIsSuccess(false);
    onClose();
  };

  if (!servico) return null;

  const dadosIncompletos = !getValues("cliente_nome") || !telefoneValido(getValues("cliente_whatsapp"));

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto">
        {isSuccess ? (
          // ── Sucesso ──
          <div className="py-6 text-center space-y-5 animate-in fade-in duration-200">
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <CheckCircle className="w-9 h-9 text-emerald-400" />
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold text-foreground">
                Agendamento Confirmado! ✨
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Seu horário em{" "}
                <strong className="text-foreground">
                  {profissional.nome_studio || profissional.nome}
                </strong>{" "}
                foi registrado.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface border border-border text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Serviço:</span>
                <span className="font-semibold text-gold">{servico.nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Data e Horário:</span>
                <span className="font-medium text-foreground">
                  {watchedData
                    ? format(new Date(watchedData + "T12:00:00"), "dd/MM/yyyy")
                    : ""}
                  {watchedSlot
                    ? ` às ${
                        watchedSlot.length === 5
                          ? watchedSlot
                          : format(new Date(watchedSlot), "HH:mm")
                      }`
                    : ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor:</span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(precoFinal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Local:</span>
                <span className="text-foreground">{watch("local")}</span>
              </div>
            </div>

            {profissional.whatsapp && (
              <a
                href={getWhatsAppUrl(profissional.whatsapp) ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl font-semibold text-sm bg-emerald-500 hover:bg-emerald-600 text-black transition-colors"
              >
                <Phone className="w-4 h-4" />
                Falar com o profissional no WhatsApp
              </a>
            )}

            <Button variant="outline" onClick={handleClose} className="w-full">
              Concluir
            </Button>
          </div>
        ) : (
          // ── Formulário ──
          <>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gold/10 border border-gold/25 text-gold">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <DialogTitle>Agendar Horário</DialogTitle>
                  <DialogDescription className="text-xs">
                    {profissional.nome_studio || profissional.nome} · Código #{profissional.codigo_profissional}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {/* Resumo do serviço */}
            <div className="p-3 rounded-xl bg-background border border-border flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {servico.categoria}
                </span>
                <p className="text-sm font-semibold text-foreground">{servico.nome}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3" />
                  {servico.duracao_minutos ?? 30} min
                </p>
              </div>
              <div className="text-right">
                {servico.promocao_ativa && servico.preco_promocional != null ? (
                  <>
                    <p className="text-xs text-muted-foreground line-through">
                      {formatCurrency(servico.preco_base)}
                    </p>
                    <p className="text-base font-bold text-gold">
                      {formatCurrency(servico.preco_promocional)}
                    </p>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-400 bg-red-400/10 border border-red-400/20 px-1.5 py-0.5 rounded-full">
                      <Tag className="w-3 h-3" />
                      Promoção
                    </span>
                  </>
                ) : (
                  <p className="text-base font-bold text-gold">
                    {formatCurrency(servico.preco_base)}
                  </p>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit, () => setTentativas((n) => n + 1))} className="space-y-4">
              {/* Data */}
              <div className="space-y-1.5">
                <Label>Data *</Label>
                <Controller
                  name="data"
                  control={control}
                  render={({ field }) => (
                    <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "w-full flex items-center gap-2 px-3 h-10 rounded-lg border border-border bg-background text-sm text-left",
                            "hover:border-gold/40 focus:outline-none focus:ring-2 focus:ring-gold/30 transition-colors",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="w-4 h-4 text-gold shrink-0" />
                          <span className="truncate">
                            {field.value
                              ? format(new Date(field.value + "T12:00:00"), "dd/MM/yyyy", { locale: ptBR })
                              : "Selecionar data"}
                          </span>
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="p-0">
                        <Calendar
                          mode="single"
                          selected={field.value ? new Date(field.value + "T12:00:00") : undefined}
                          onSelect={(date) => {
                            if (date) {
                              field.onChange(format(date, "yyyy-MM-dd"));
                            } else {
                              field.onChange("");
                            }
                            setCalendarOpen(false);
                          }}
                          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  )}
                />
                {procurandoDia && !watchedData && (
                  <p role="status" className="text-xs text-muted-foreground">
                    Procurando o próximo dia com horário livre...
                  </p>
                )}
                {errors.data && <ErroCampo id="ag-erro-data">{errors.data.message}</ErroCampo>}
              </div>

              {/* Horários disponíveis */}
              {watchedData && (
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                    Horário disponível *
                  </Label>
                  <GradeHorarios
                    consulta={horarios}
                    valor={watchedSlot}
                    onEscolher={(h) => setValue("slot", h, { shouldValidate: true })}
                    vazio={
                    <div className="py-4 px-3 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg space-y-2">
                      <p>Nenhum horário disponível nesta data.</p>
                      {entrouEspera?.data === watchedData ? (
                        <p className="text-emerald-400 font-medium">
                          ✓ Você está na lista de espera{entrouEspera.posicao ? ` (${entrouEspera.posicao}º lugar)` : ""}. Se abrir um horário, aparece em &quot;Meus Agendamentos&quot; e o profissional pode te chamar no WhatsApp.
                        </p>
                      ) : (
                        <>
                          <p>Escolha outra data ou entre na lista de espera deste dia.</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={entrandoEspera}
                            onClick={entrarListaEspera}
                            className="gap-1.5 border-gold/40 text-gold hover:bg-gold/10"
                          >
                            {entrandoEspera ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "⏳"}
                            Avise-me se abrir horário
                          </Button>
                        </>
                      )}
                    </div>
                    }
                  />
                  {errors.slot && <ErroCampo id="ag-erro-slot">{errors.slot.message}</ErroCampo>}
                </div>
              )}

              {/* Local de Atendimento */}
              <div className="space-y-1.5">
                <Label>Local *</Label>
                <Controller
                  name="local"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger aria-label="Local" className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Studio">{profissao.noLocal}</SelectItem>
                        <SelectItem value="Domicílio">A Domicílio</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {watch("local") === "Domicílio" && (
                <div className="space-y-1.5">
                  <Label htmlFor="endereco">Endereço do atendimento</Label>
                  <Input
                    id="endereco"
                    placeholder="Rua, número, bairro e referência"
                    maxLength={200}
                    className="bg-background"
                    {...register("endereco")}
                  />
                </div>
              )}

              {/* Forma de Pagamento (suporte a pagamento misto) */}
              <Expansivel titulo="Forma de pagamento" resumo={watch("forma_pagamento") || "A combinar"}>
                <p className="text-xs text-muted-foreground">Escolha uma ou mais.</p>
                <Controller
                  name="forma_pagamento"
                  control={control}
                  render={({ field }) => (
                    <PaymentSelector
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </Expansivel>

              {/* Dados do cliente */}
              <Expansivel
                titulo="Seus dados"
                resumo={
                  dadosCarregados
                    ? [watch("cliente_nome"), watch("cliente_whatsapp")].filter(Boolean).join(" · ")
                    : "Carregando..."
                }
                forcarAberto={
                  errors.cliente_nome || errors.cliente_whatsapp || errors.cliente_email
                    ? tentativas + 1
                    : dadosCarregados && dadosIncompletos
                }
              >

                <div className="space-y-1.5">
                  <Label htmlFor="cliente_nome">Seu Nome Completo *</Label>
                  <Input
                    id="cliente_nome"
                    autoComplete="name"
                    placeholder="Como podemos te chamar?"
                    className="bg-background"
                    {...register("cliente_nome")} {...ariaErro("ag-erro-cliente_nome", errors.cliente_nome)}
                  />
                  {errors.cliente_nome && (
                    <ErroCampo id="ag-erro-cliente_nome">{errors.cliente_nome.message}</ErroCampo>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="cliente_whatsapp">WhatsApp *</Label>
                    <CampoTelefone id="cliente_whatsapp" className="bg-background" {...register("cliente_whatsapp")} {...ariaErro("ag-erro-cliente_whatsapp", errors.cliente_whatsapp)} />
                    {errors.cliente_whatsapp && (
                      <ErroCampo id="ag-erro-cliente_whatsapp">{errors.cliente_whatsapp.message}</ErroCampo>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cliente_email">
                      E-mail{" "}
                      <span className="text-xs text-muted-foreground font-normal">(confirmação)</span>
                    </Label>
                    <Input
                      id="cliente_email"
                      type="email"
                      autoComplete="email"
                      placeholder="seu@email.com"
                      className="bg-background"
                      {...register("cliente_email")} {...ariaErro("ag-erro-cliente_email", errors.cliente_email)}
                    />
                    {errors.cliente_email && (
                      <ErroCampo id="ag-erro-cliente_email">{errors.cliente_email.message}</ErroCampo>
                    )}
                  </div>
                </div>

              </Expansivel>

              <Expansivel
                titulo="Observações"
                resumo={watch("observacoes") || "Opcional"}
                forcarAberto={errors.observacoes ? tentativas + 1 : false}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="observacoes" className="sr-only">Observações (opcional)</Label>
                  <Textarea
                    id="observacoes"
                    placeholder={profissao.dicaObservacoes}
                    rows={2}
                    className="bg-background"
                    {...register("observacoes")} {...ariaErro("ag-erro-observacoes", errors.observacoes)}
                  />
                  {errors.observacoes && (
                    <ErroCampo id="ag-erro-observacoes">{errors.observacoes.message}</ErroCampo>
                  )}
                </div>
              </Expansivel>

              {dadosCarregados && !clienteUserId && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <p className="font-semibold">Login obrigatório</p>
                  <p className="mt-0.5">
                    Você precisa estar conectado à sua conta de cliente para confirmar este agendamento.
                  </p>
                </div>
              )}

              <p className="flex items-baseline justify-between gap-3 border-t border-border pt-3 text-sm">
                <span className="text-muted-foreground">Total</span>
                <strong className="text-lg text-gold">{formatCurrency(precoFinal)}</strong>
              </p>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || !watchedSlot || !clienteUserId}
                >
                  {isSubmitting ? (
                    <Espera id="agendar">Agendando...</Espera>
                  ) : !dadosCarregados ? (
                    "Carregando..."
                  ) : !clienteUserId ? (
                    "Faça login para confirmar"
                  ) : !watchedData ? (
                    "Escolha a data"
                  ) : !watchedSlot ? (
                    "Escolha um horário"
                  ) : (
                    "Confirmar Agendamento"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
