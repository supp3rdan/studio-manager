"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Tag, Clock } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createServico, updateServico } from "@/lib/queries/servicos";
import { duracaoSugerida, getProfissao } from "@/lib/profissoes";
import type { Servico } from "@/types/database";
import { CampoMoeda } from "@/components/ui/campo-moeda";
import { ErroCampo, ariaErro } from "@/components/ui/erro-campo";
import { Expansivel } from "@/components/ui/expansivel";

const schema = z
  .object({
    nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
    categoria: z.string().min(1, "Escolha uma categoria"),
    preco_base: z.number({ invalid_type_error: "Informe o preço" }).min(0, "O preço não pode ser negativo"),
    preco_promocional: z.number().min(0, "O preço não pode ser negativo").nullable().optional(),
    promocao_ativa: z.boolean(),
    duracao_minutos: z.number({ invalid_type_error: "Informe a duração" }).min(5, "Mínimo de 5 minutos").max(480, "Máximo de 8 horas"),
    tipo: z.enum(["Tabela Padrão", "Promoção"] as const),
    ativo: z.boolean(),
  })
  .refine(
    (d) =>
      !d.promocao_ativa ||
      (d.preco_promocional !== null &&
        d.preco_promocional !== undefined &&
        d.preco_promocional >= 0),
    {
      message: "Informe o preço promocional para ativar a promoção",
      path: ["preco_promocional"],
    }
  );

type FormData = z.infer<typeof schema>;

interface ServicoFormProps {
  open: boolean;
  onClose: () => void;
  servico?: Servico | null;
  categorias: string[];
  profissao?: string | null;
}

export function ServicoForm({ open, onClose, servico, categorias, profissao }: ServicoFormProps) {
  const primeiraCategoria = categorias[0] ?? "";
  const isEditing = !!servico;

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      nome: "",
      categoria: "",
      preco_base: 0,
      preco_promocional: null,
      promocao_ativa: false,
      duracao_minutos: 60,
      tipo: "Tabela Padrão",
      ativo: true,
    },
  });

  const watchPromocaoAtiva = watch("promocao_ativa");
  const watchCategoria = watch("categoria");

  // Preenche o form ao abrir/editar
  useEffect(() => {
    if (open) {
      const categoriaDefault = servico?.categoria ?? primeiraCategoria;
      reset({
        nome: servico?.nome ?? "",
        categoria: categoriaDefault,
        preco_base: servico?.preco_base ?? 0,
        preco_promocional: servico?.preco_promocional ?? null,
        promocao_ativa: servico?.promocao_ativa ?? false,
        duracao_minutos: servico?.duracao_minutos ?? duracaoSugerida(categoriaDefault, profissao),
        tipo: servico?.tipo ?? "Tabela Padrão",
        ativo: servico?.ativo ?? true,
      });
    }
  }, [open, servico, reset, primeiraCategoria, profissao]);

  // Ao mudar categoria em serviço NOVO, ajusta duração automaticamente
  useEffect(() => {
    if (!isEditing && watchCategoria) {
      setValue("duracao_minutos", duracaoSugerida(watchCategoria, profissao));
    }
  }, [watchCategoria, isEditing, setValue, profissao]);

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        preco_promocional: data.preco_promocional ?? null,
        promocao_ativa: data.promocao_ativa && data.preco_promocional != null,
      };
      if (isEditing) {
        await updateServico(servico.id, payload);
        toast.success("Serviço atualizado ✓");
      } else {
        await createServico(payload);
        toast.success("Serviço cadastrado ✓");
      }
      onClose();
    } catch (err: any) {
      toast.error("Erro ao salvar serviço", { description: err?.message });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Serviço" : "Novo Serviço"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Atualize os dados do serviço." : "Preencha os dados do novo serviço."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {/* Nome */}
          <div className="space-y-1.5">
            <Label htmlFor="nome">Nome do Serviço *</Label>
            <Input id="nome" placeholder={`Ex: ${getProfissao(profissao).exemploServico}`} {...register("nome")} {...ariaErro("servico-erro-nome", errors.nome)} />
            {errors.nome && <ErroCampo id="servico-erro-nome">{errors.nome.message}</ErroCampo>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Categoria */}
            <div className="space-y-1.5">
              <Label>Categoria *</Label>
              <Controller
                name="categoria"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger aria-label="Categoria">
                      <SelectValue placeholder="Categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      {categorias.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* Duração */}
            <div className="space-y-1.5">
              <Label htmlFor="duracao_minutos" className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                Duração (min) *
              </Label>
              <Input
                id="duracao_minutos"
                type="number"
                min="5"
                max="480"
                step="5"
                {...register("duracao_minutos", { valueAsNumber: true })} {...ariaErro("servico-erro-duracao_minutos", errors.duracao_minutos)}
              />
              {errors.duracao_minutos && (
                <ErroCampo id="servico-erro-duracao_minutos">{errors.duracao_minutos.message}</ErroCampo>
              )}
            </div>
          </div>

          {/* Preço base */}
          <div className="space-y-1.5">
            <Label htmlFor="preco_base">Preço Base (R$) *</Label>
            <Controller
              name="preco_base"
              control={control}
              render={({ field }) => <CampoMoeda id="preco_base" {...field} {...ariaErro("servico-erro-preco_base", errors.preco_base)} />}
            />
            {errors.preco_base && (
              <ErroCampo id="servico-erro-preco_base">{errors.preco_base.message}</ErroCampo>
            )}
          </div>

          {/* Preço Promocional */}
          <Expansivel
            titulo="Preço promocional"
            resumo="Opcional"
            abertoInicial={servico?.preco_promocional != null}
            forcarAberto={!!errors.preco_promocional}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-gold" />
                <span className="text-sm font-medium text-foreground">Ativar promoção</span>
              </div>
              <Controller
                name="promocao_ativa"
                control={control}
                render={({ field }) => (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={field.value}
                    aria-label="Ativar promoção"
                    onClick={() => field.onChange(!field.value)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      field.value ? "bg-gold" : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                        field.value ? "translate-x-4" : "translate-x-1"
                      }`}
                    />
                  </button>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="preco_promocional" className="text-xs text-muted-foreground">
                Valor promocional (R$)
              </Label>
              <Controller
              name="preco_promocional"
              control={control}
              render={({ field }) => <CampoMoeda id="preco_promocional" {...field} {...ariaErro("servico-erro-preco_promocional", errors.preco_promocional)} />}
            />
              {errors.preco_promocional && (
                <ErroCampo id="servico-erro-preco_promocional">{errors.preco_promocional.message}</ErroCampo>
              )}
            </div>

            {watchPromocaoAtiva && (
              <p className="text-xs text-gold">
                ✦ Promoção ativa — clientes verão o preço promocional ao agendar.
              </p>
            )}
          </Expansivel>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Salvando...</>
              ) : isEditing ? "Salvar Alterações" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

