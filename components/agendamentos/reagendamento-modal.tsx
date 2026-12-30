"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CalendarIcon, Clock } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { createClient } from "@/lib/supabase/client";
import { avisarHorarioLiberado } from "@/lib/queries/agendamentos";
import { formatDateTime, formatTime, cn, toManausISO } from "@/lib/utils";
import type { Agendamento } from "@/types/database";
import { ErroCampo } from "@/components/ui/erro-campo";
import { Espera } from "@/components/ui/espera";
import { GradeHorarios } from "@/components/agendamentos/grade-horarios";
import { useHorarios } from "@/lib/use-horarios";

const schema = z.object({
  data: z.string().min(1, "Selecione a data"),
  hora: z.string().min(1, "Selecione o horário"),
});
type FormData = z.infer<typeof schema>;

interface ReagendamentoModalProps {
  open: boolean;
  onClose: () => void;
  agendamento: Agendamento | null;
  profissionalId: string;
  /** "cliente": a própria cliente remarca (regra de 2h). */
  modo?: "profissional" | "cliente";
}

export function ReagendamentoModal({
  open,
  onClose,
  agendamento,
  profissionalId,
  modo = "profissional",
}: ReagendamentoModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [calendarioAberto, setCalendarioAberto] = useState(false);

  const { handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { data: "", hora: "" },
  });

  const selectedDate = watch("data");
  const selectedHora = watch("hora");

  const consulta = useHorarios(
    open && agendamento ? profissionalId : undefined,
    selectedDate,
    agendamento?.servicos?.duracao_minutos ?? 30
  );

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;
    setValue("data", format(date, "yyyy-MM-dd"), { shouldValidate: true });
    setValue("hora", "");
    setCalendarioAberto(false);
  };

  const onSubmit = async (data: FormData) => {
    if (!agendamento) return;
    setSubmitting(true);
    try {
      const novaDataHora = toManausISO(
        data.data,
        data.hora.length === 5 ? data.hora : formatTime(data.hora)
      );

      if (modo === "cliente") {
        const res = await fetch(`/api/agendamentos/${agendamento.id}/reagendar`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data_hora: novaDataHora }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Erro ao remarcar");
        toast.success("Horário remarcado! O profissional foi avisado.");
      } else {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Não autenticado");

        const { error } = await supabase.rpc("reagendar_agendamento", {
          p_agendamento_id: agendamento.id,
          p_profissional_user_id: user.id,
          p_nova_data_hora: novaDataHora,
        });
        if (error) throw error;
        avisarHorarioLiberado(agendamento.data_hora);
        toast.success("Agendamento reagendado com sucesso!");
      }

      reset();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Erro ao reagendar agendamento");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!agendamento) return null;

  const dataAtual = new Date(agendamento.data_hora);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-gold" />
            Reagendar Atendimento
          </DialogTitle>
          <DialogDescription>
            {modo === "cliente"
              ? "Escolha um novo dia e horário livre."
              : "Selecione nova data e horário. Os outros dados serão mantidos."}
          </DialogDescription>
        </DialogHeader>

        {/* Info do agendamento atual */}
        <div className="p-3.5 rounded-xl bg-surface border border-border">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-1">
            Agendamento atual
          </p>
          <p className="text-sm font-semibold text-foreground">
            {modo === "cliente"
              ? agendamento.profissional?.nome_studio || agendamento.profissional?.nome || "Studio"
              : agendamento.clientes?.nome || "Cliente"}
            {agendamento.servicos?.nome && (
              <span className="text-gold"> · {agendamento.servicos.nome}</span>
            )}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {formatDateTime(agendamento.data_hora)}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Seletor de Data */}
          <div className="space-y-1.5">
            <Label>Nova Data</Label>
            <Popover open={calendarioAberto} onOpenChange={setCalendarioAberto}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate
                    ? format(new Date(selectedDate + "T12:00:00"), "dd/MM/yyyy", { locale: ptBR })
                    : "Selecionar data"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate ? new Date(selectedDate + "T12:00:00") : undefined}
                  onSelect={handleDateSelect}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  locale={ptBR}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {errors.data && <ErroCampo id="campo-erro-data">{errors.data.message}</ErroCampo>}
          </div>

          {/* Seletor de Horário */}
          <div className="space-y-1.5">
            <Label>Novo Horário</Label>
            {selectedDate ? (
              <GradeHorarios
                consulta={consulta}
                valor={selectedHora}
                onEscolher={(h) => setValue("hora", h, { shouldValidate: true })}
                vazio={
                  <p className="text-sm text-muted-foreground py-2">
                    Nenhum horário disponível nesta data.
                  </p>
                }
              />
            ) : (
              <p className="text-sm text-muted-foreground py-2">
                Selecione uma data para ver os horários.
              </p>
            )}
            {errors.hora && <ErroCampo id="campo-erro-hora">{errors.hora.message}</ErroCampo>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Espera id="remarcar">Remarcando...</Espera>
              ) : (
                "Confirmar Reagendamento"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
