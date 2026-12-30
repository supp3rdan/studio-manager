"use client";

import { Logo } from "@/components/tema/logo";
import { Suspense, useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Loader2,
  UserPlus,
  CheckCircle,
  Briefcase,
  Heart,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { caminhoSeguro } from "@/lib/caminho-seguro";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { PROFISSOES, getProfissao } from "@/lib/profissoes";
import { CampoTelefone } from "@/components/ui/campo-telefone";
import { normalizarTelefone, telefoneValido } from "@/lib/formatos";
import { ErroCampo, ariaErro } from "@/components/ui/erro-campo";

const registerSchema = z
  .object({
    tipo_usuario: z.enum(["profissional", "cliente"]),
    nome: z.string().min(2, "Informe seu nome completo"),
    whatsapp: z.string().refine(telefoneValido, "Informe um WhatsApp válido com DDD"),
    nome_studio: z.string().optional(),
    profissao: z.string().optional(),
    profissao_personalizada: z.string().max(60, "Use até 60 caracteres").optional(),
    email: z.string().email("E-mail inválido"),
    password: z
      .string()
      .min(8, "A senha deve ter pelo menos 8 caracteres")
      .regex(/[A-Z]/, "A senha deve conter ao menos uma letra maiúscula")
      .regex(/[0-9]/, "A senha deve conter ao menos um número"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  })
  .refine((d) => d.tipo_usuario !== "profissional" || !!d.profissao, {
    message: "Escolha sua profissão",
    path: ["profissao"],
  })
  .refine(
    (d) =>
      d.tipo_usuario !== "profissional" ||
      d.profissao !== "outro" ||
      !!d.profissao_personalizada?.trim(),
    { message: "Informe sua profissão", path: ["profissao_personalizada"] }
  );

type RegisterForm = z.infer<typeof registerSchema>;

function RegisterFormContent() {
  const searchParams = useSearchParams();
  const nextUrl = caminhoSeguro(searchParams.get("next") || searchParams.get("redirect"));
  const isAgendamentoFlow = searchParams.get("msg") === "agendar" || (nextUrl && nextUrl.includes("/p/"));
  const defaultTipo = searchParams.get("tipo") === "profissional" ? "profissional" : "cliente";

  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [tipoUsuario, setTipoUsuario] = useState<"profissional" | "cliente">(defaultTipo);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors, touchedFields },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: {
      tipo_usuario: defaultTipo,
      nome: "",
      whatsapp: "",
      nome_studio: "",
      profissao: "",
      profissao_personalizada: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    setValue("tipo_usuario", tipoUsuario);
  }, [tipoUsuario, setValue]);

  const profissaoEscolhida = watch("profissao");
  const profissao = getProfissao(profissaoEscolhida || "outro");

  const handleTipoChange = (tipo: "profissional" | "cliente") => {
    setTipoUsuario(tipo);
    setValue("tipo_usuario", tipo);
  };

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      const emailRedirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(nextUrl || "/email-confirmado")}`
          : undefined;

      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo,
          data: {
            tipo_usuario: data.tipo_usuario,
            nome: data.nome.trim(),
            whatsapp: normalizarTelefone(data.whatsapp),
            nome_studio:
              data.tipo_usuario === "profissional"
                ? data.nome_studio?.trim() || null
                : null,
            ...(data.tipo_usuario === "profissional" && {
              profissao: data.profissao,
              profissao_personalizada:
                data.profissao === "outro" ? data.profissao_personalizada?.trim() : null,
            }),
          },
        },
      });

      if (error) {
        let description = error.message;
        if (error.message.toLowerCase().includes("already registered")) {
          description = "Este e-mail já está cadastrado. Tente fazer login.";
        } else if (error.message.toLowerCase().includes("invalid email")) {
          description = "E-mail inválido.";
        } else if (error.message.toLowerCase().includes("weak password")) {
          description =
            "Senha muito fraca. Use ao menos 8 caracteres com letras e números.";
        }
        toast.error("Erro ao criar conta", { description });
        return;
      }

      setSuccess(true);
    } catch {
      toast.error("Erro inesperado. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const loginLink = nextUrl
    ? `/login?next=${encodeURIComponent(nextUrl)}`
    : "/login";

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden py-12 px-4">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gold/5 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gold/10 border border-gold/20 novo:bg-transparent novo:border-transparent mb-4">
            <Logo className="w-8 h-8 text-gold" />
          </div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Studio Manager
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Crie sua conta para começar
          </p>
        </div>

        {/* Card */}
        <div className="bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
          {/* Banner de aviso se veio do agendamento */}
          {isAgendamentoFlow && (
            <div className="p-3.5 rounded-xl bg-gold/10 border border-gold/25 flex items-start gap-3">
              <Calendar className="w-5 h-5 text-gold shrink-0 mt-0.5" />
              <div className="text-xs text-foreground">
                <p className="font-semibold text-gold">Cadastro de cliente para agendamento</p>
                <p className="text-muted-foreground mt-0.5">
                  Preencha seus dados para criar sua conta de cliente e agendar seu horário.
                </p>
              </div>
            </div>
          )}

          {success ? (
            // ── Success state ──
            <div className="text-center space-y-4 py-4">
              <div className="flex justify-center">
                <CheckCircle className="w-14 h-14 text-emerald-400" />
              </div>
              <h2 className="text-xl font-bold text-foreground">
                Conta criada com sucesso!
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Enviamos um link de confirmação para o seu e-mail. Basta clicar
                no link recebido para ativar sua conta e acessar seu portal de agendamentos.
              </p>
              <Link
                href={loginLink}
                className="inline-flex items-center justify-center w-full py-3 px-6 rounded-lg font-semibold text-sm bg-gold hover:bg-gold-light text-gold-contraste transition-all duration-200 mt-2 shadow-lg shadow-gold/20"
              >
                Ir para o login
              </Link>
            </div>
          ) : (
            // ── Form ──
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Type selector */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                  Você deseja se cadastrar como:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleTipoChange("cliente")}
                    className={cn(
                      "flex flex-col items-center justify-center p-3.5 rounded-xl border text-sm font-medium transition-all text-center",
                      tipoUsuario === "cliente"
                        ? "border-gold bg-gold/10 text-foreground ring-1 ring-gold"
                        : "border-border bg-background text-muted-foreground hover:bg-realce/5"
                    )}
                  >
                    <Heart
                      className={cn(
                        "w-5 h-5 mb-1.5",
                        tipoUsuario === "cliente"
                          ? "text-gold"
                          : "text-muted-foreground"
                      )}
                    />
                    <span className="font-semibold text-sm">Sou Cliente</span>
                    <span className="text-[11px] text-muted-foreground mt-0.5">
                      Agendar serviços
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTipoChange("profissional")}
                    className={cn(
                      "flex flex-col items-center justify-center p-3.5 rounded-xl border text-sm font-medium transition-all text-center",
                      tipoUsuario === "profissional"
                        ? "border-gold bg-gold/10 text-foreground ring-1 ring-gold"
                        : "border-border bg-background text-muted-foreground hover:bg-realce/5"
                    )}
                  >
                    <Briefcase
                      className={cn(
                        "w-5 h-5 mb-1.5",
                        tipoUsuario === "profissional"
                          ? "text-gold"
                          : "text-muted-foreground"
                      )}
                    />
                    <span className="font-semibold text-sm">Sou Profissional</span>
                    <span className="text-[11px] text-muted-foreground mt-0.5">
                      Gerenciar minha agenda
                    </span>
                  </button>
                </div>
              </div>

              {/* Nome */}
              <div>
                <label
                  htmlFor="nome"
                  className="block text-sm font-medium text-foreground mb-1"
                >
                  Nome Completo *
                </label>
                <input
                  id="nome"
                  type="text"
                  placeholder="Seu nome completo"
                  {...register("nome")} {...ariaErro("campo-erro-nome", errors.nome)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
                />
                {errors.nome && (
                  <ErroCampo id="campo-erro-nome" className="mt-1">{errors.nome.message}</ErroCampo>
                )}
              </div>

              {/* WhatsApp */}
              <div>
                <label
                  htmlFor="whatsapp"
                  className="block text-sm font-medium text-foreground mb-1"
                >
                  WhatsApp *
                </label>
                <CampoTelefone id="whatsapp" className="h-auto px-3.5 py-2.5 border-border" {...register("whatsapp")} {...ariaErro("campo-erro-whatsapp", errors.whatsapp)} />
                {errors.whatsapp && (
                  <ErroCampo id="campo-erro-whatsapp" className="mt-1">{errors.whatsapp.message}</ErroCampo>
                )}
              </div>

              {/* Profissão e nome do negócio (apenas se profissional) */}
              {tipoUsuario === "profissional" && (
                <div>
                  <label htmlFor="profissao" className="block text-sm font-medium text-foreground mb-1">
                    Sua profissão *
                  </label>
                  <select
                    id="profissao"
                    {...register("profissao")} {...ariaErro("campo-erro-profissao", errors.profissao)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
                  >
                    <option value="" disabled>Escolha...</option>
                    {PROFISSOES.map((p) => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                  {errors.profissao && (
                    <ErroCampo id="campo-erro-profissao" className="mt-1">{errors.profissao.message}</ErroCampo>
                  )}
                  {profissaoEscolhida === "outro" && (
                    <input
                      type="text"
                      aria-label="Qual é a sua profissão?"
                      placeholder="Qual é a sua profissão?"
                      maxLength={60}
                      {...register("profissao_personalizada")} {...ariaErro("campo-erro-profissao_personalizada", errors.profissao_personalizada)}
                      className="mt-2 w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
                    />
                  )}
                  {profissaoEscolhida === "outro" && errors.profissao_personalizada && (
                    <ErroCampo id="campo-erro-profissao_personalizada" className="mt-1">{errors.profissao_personalizada.message}</ErroCampo>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">Você pode mudar depois.</p>
                </div>
              )}
              {tipoUsuario === "profissional" && (
                <div className="animate-in fade-in duration-200">
                  <label
                    htmlFor="nome_studio"
                    className="block text-sm font-medium text-foreground mb-1"
                  >
                    {profissao.rotuloNegocio}{" "}
                    <span className="text-xs text-muted-foreground font-normal">
                      (opcional)
                    </span>
                  </label>
                  <input
                    id="nome_studio"
                    type="text"
                    placeholder={`Ex: ${profissao.exemploNegocio}`}
                    {...register("nome_studio")}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
                  />
                </div>
              )}

              {/* E-mail */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-foreground mb-1"
                >
                  E-mail *
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="seuemail@exemplo.com"
                  {...register("email")} {...ariaErro("campo-erro-email", errors.email)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
                />
                {errors.email && (
                  <ErroCampo id="campo-erro-email" className="mt-1">{errors.email.message}</ErroCampo>
                )}
              </div>

              {/* Senhas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-foreground mb-1"
                  >
                    Senha *
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo 8 caracteres"
                    {...register("password", {
                      onChange: () => touchedFields.confirmPassword && trigger("confirmPassword"),
                    })} {...ariaErro("campo-erro-password", errors.password)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
                  />
                  {errors.password && (
                    <ErroCampo id="campo-erro-password" className="mt-1">{errors.password.message}</ErroCampo>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-medium text-foreground mb-1"
                  >
                    Confirmar Senha *
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repita a senha"
                    {...register("confirmPassword")} {...ariaErro("campo-erro-confirmPassword", errors.confirmPassword)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
                  />
                  {errors.confirmPassword && (
                    <ErroCampo id="campo-erro-confirmPassword" className="mt-1">{errors.confirmPassword.message}</ErroCampo>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                A senha deve conter ao menos 8 caracteres, uma letra maiúscula e
                um número.
              </p>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold text-sm transition-all duration-200 bg-gold hover:bg-gold-light text-gold-contraste disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-gold/20 mt-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    {tipoUsuario === "profissional"
                      ? "Cadastrar como Profissional"
                      : "Cadastrar como Cliente"}
                  </>
                )}
              </button>

              <p className="text-center text-sm text-muted-foreground pt-1">
                Já tem uma conta?{" "}
                <Link
                  href={loginLink}
                  className="text-gold hover:underline font-medium"
                >
                  Fazer login
                </Link>
              </p>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Seus dados estão protegidos · Studio Manager
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-gold animate-spin" />
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}
