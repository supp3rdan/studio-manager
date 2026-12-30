"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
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
import { Loader2, Copy, Check, Palette, Sparkles } from "lucide-react";
import { updatePerfilAtual } from "@/lib/queries/perfis";
import { PROFISSOES, getProfissao, suportaProfissoes, unirCategorias } from "@/lib/profissoes";
import type { Perfil } from "@/types/database";
import { CampoTelefone } from "@/components/ui/campo-telefone";
import { mascararTelefone, normalizarTelefone, telefoneValido } from "@/lib/formatos";
import { ErroCampo, ariaErro } from "@/components/ui/erro-campo";

const schema = z.object({
  nome: z.string().min(2, "Informe seu nome"),
  nome_studio: z.string().optional().nullable(),
  whatsapp: z.string().refine((v) => !v || telefoneValido(v), "Número incompleto: confira o DDD e os dígitos"),
  profissao: z.string(),
  visivel_na_busca: z.boolean(),
  profissao_personalizada: z.string().max(60, "Use até 60 caracteres").optional(),
}).refine((d) => d.profissao !== "outro" || !!d.profissao_personalizada?.trim(), {
  message: "Informe sua profissão",
  path: ["profissao_personalizada"],
});

type FormData = z.infer<typeof schema>;

interface PerfilModalProps {
  open: boolean;
  onClose: () => void;
  perfil: Perfil | null;
  onUpdated: (updated: Perfil) => void;
}

export function PerfilModal({
  open,
  onClose,
  perfil,
  onUpdated,
}: PerfilModalProps) {
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    values: {
      nome: perfil?.nome ?? "",
      nome_studio: perfil?.nome_studio ?? "",
      whatsapp: mascararTelefone(perfil?.whatsapp),
      profissao: perfil?.profissao ?? "",
      visivel_na_busca: perfil?.visivel_na_busca ?? true,
      profissao_personalizada: perfil?.profissao_personalizada ?? "",
    },
  });
  const podeEscolherProfissao = perfil?.tipo_usuario === "profissional" && suportaProfissoes(perfil);
  const podeOcultar =
    perfil?.tipo_usuario === "profissional" && perfil.visivel_na_busca !== undefined;
  const profissaoEscolhida = watch("profissao");
  const profissao = getProfissao(profissaoEscolhida);

  const handleCopyLink = () => {
    if (!perfil?.codigo_profissional) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/p/${perfil.codigo_profissional}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link público copiado com sucesso!", {
      description: url,
    });
    setTimeout(() => setCopied(false), 2500);
  };

  const onSubmit = async (data: FormData) => {
    try {
      const updated = await updatePerfilAtual({
        nome: data.nome.trim(),
        nome_studio: data.nome_studio?.trim() || null,
        whatsapp: normalizarTelefone(data.whatsapp) || null,
        ...(podeOcultar && { visivel_na_busca: data.visivel_na_busca }),
        ...(podeEscolherProfissao && {
          profissao: data.profissao || null,
          profissao_personalizada:
            data.profissao === "outro" ? data.profissao_personalizada!.trim() : null,
          // Lista personalizada: mantém as atuais e soma as da nova profissão
          ...(perfil?.categorias && data.profissao !== (perfil.profissao ?? "") && {
            categorias: unirCategorias(
              perfil.categorias,
              Object.keys(getProfissao(data.profissao).categorias)
            ).slice(0, Math.max(perfil.categorias.length, 40)),
          }),
        }),
      });
      toast.success("Perfil atualizado com sucesso!");
      onUpdated(updated);
      onClose();
    } catch {
      toast.error("Erro ao atualizar perfil");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-gold" />
            Configurações do Perfil
          </DialogTitle>
          <DialogDescription>
            Atualize as suas informações e dados de contato.
          </DialogDescription>
        </DialogHeader>

        {perfil?.codigo_profissional && (
          <div className="p-4 rounded-xl bg-gold/10 border border-gold/25 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-gold uppercase tracking-wider">
                  Seu Código de Agendamento
                </span>
                <p className="text-2xl font-black text-foreground tracking-widest mt-0.5">
                  #{perfil.codigo_profissional}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="gap-1.5 border-gold/40 hover:bg-gold/20"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar Link
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Envie esse código ou o link direto para seus clientes agendarem horários com você.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="nome">Seu Nome *</Label>
            <Input id="nome" {...register("nome")} {...ariaErro("perfil-erro-nome", errors.nome)} />
            {errors.nome && (
              <ErroCampo id="perfil-erro-nome">{errors.nome.message}</ErroCampo>
            )}
          </div>

          {podeEscolherProfissao && (
            <div className="space-y-1.5">
              <Label htmlFor="profissao">Profissão</Label>
              <select
                id="profissao"
                {...register("profissao")}
                className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm"
              >
                {!perfil?.profissao && <option value="">Manter como está</option>}
                {PROFISSOES.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
              {profissaoEscolhida === "outro" && (
                <Input
                  aria-label="Qual é a sua profissão?"
                  placeholder="Qual é a sua profissão?"
                  maxLength={60}
                  {...register("profissao_personalizada")} {...ariaErro("perfil-erro-profissao_personalizada", errors.profissao_personalizada)}
                />
              )}
              {profissaoEscolhida === "outro" && errors.profissao_personalizada && (
                <ErroCampo id="perfil-erro-profissao_personalizada">{errors.profissao_personalizada.message}</ErroCampo>
              )}
              <p className="text-xs text-muted-foreground">
                Seus serviços e agendamentos não mudam. As categorias ficam em Serviços → Categorias.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="nome_studio">{profissao.rotuloNegocio}</Label>
            <Input
              id="nome_studio"
              placeholder={`Ex: ${profissao.exemploNegocio}`}
              {...register("nome_studio")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="whatsapp">WhatsApp de Contato</Label>
            <CampoTelefone id="whatsapp" {...register("whatsapp")} {...ariaErro("perfil-erro-whatsapp", errors.whatsapp)} />
            {errors.whatsapp && (
              <ErroCampo id="perfil-erro-whatsapp">{errors.whatsapp.message}</ErroCampo>
            )}
          </div>

          {podeOcultar && (
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                {...register("visivel_na_busca")}
                className="mt-0.5 h-4 w-4 accent-gold"
              />
              <span>
                Aparecer na lista de profissionais
                <span className="block text-xs text-muted-foreground">
                  Mostra seu nome, profissão e categorias. Você entra na lista ao ter um serviço ativo.
                </span>
              </span>
            </label>
          )}

          <Link
            href="/aparencia"
            onClick={onClose}
            className="flex items-center gap-2 text-sm font-medium text-gold hover:underline"
          >
            <Palette className="w-4 h-4" />
            Mudar o visual do app
          </Link>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar Alterações"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

