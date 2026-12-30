"use client";

import { Logo } from "@/components/tema/logo";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Calendar } from "lucide-react";
import Link from "next/link";
import { caminhoSeguro } from "@/lib/caminho-seguro";
import { createClient } from "@/lib/supabase/client";
import { ErroCampo, ariaErro } from "@/components/ui/erro-campo";
import { EsqueletoAcesso } from "@/components/ui/esqueleto";

const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
});

type LoginForm = z.infer<typeof loginSchema>;

function LoginFormContent() {
  const [etapa, setEtapa] = useState<string | null>(null);
  const isLoading = etapa !== null;

  // Voltar com o botão do navegador restaura a página como estava: libera o botão
  useEffect(() => {
    const aoVoltar = (e: PageTransitionEvent) => e.persisted && setEtapa(null);
    window.addEventListener("pageshow", aoVoltar);
    return () => window.removeEventListener("pageshow", aoVoltar);
  }, []);

  const searchParams = useSearchParams();
  const nextUrl = caminhoSeguro(searchParams.get("next") || searchParams.get("redirect"));
  const isAgendamentoFlow = searchParams.get("msg") === "agendar" || (nextUrl && nextUrl.includes("/p/"));

  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), mode: "onTouched" });

  const onSubmit = async (data: LoginForm) => {
    setEtapa("Entrando...");
    let entrou = false;
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        let description = error.message;
        if (error.message === "Invalid login credentials") {
          description = "E-mail ou senha incorretos.";
        } else if (error.message.toLowerCase().includes("email not confirmed")) {
          description = "E-mail não confirmado. Verifique sua caixa de entrada.";
        }

        toast.error("Falha no login", { description });
        return;
      }

      entrou = true;
      setEtapa(nextUrl ? "Voltando para onde você estava..." : "Abrindo sua agenda...");

      // Se houver URL de retorno (ex: página do profissional para agendar)
      if (nextUrl) {
        toast.success("Login realizado com sucesso! ✨");
        window.location.href = nextUrl;
        return;
      }

      // Detect role to redirect to right portal
      let target = "/dashboard";
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: perfil } = await supabase
          .from("perfis")
          .select("tipo_usuario")
          .eq("id", user.id)
          .maybeSingle();

        if (perfil?.tipo_usuario === "cliente") {
          target = "/cliente/agendamentos";
        }
      }

      toast.success("Bem-vindo(a) de volta! ✨");
      window.location.href = target;
    } catch {
      entrou = false;
      toast.error("Falha de conexão. Tente de novo.");
    } finally {
      // Se entrou, segue ocupado até o navegador trocar de página
      if (!entrou) setEtapa(null);
    }
  };

  const registerLink = nextUrl
    ? `/register?next=${encodeURIComponent(nextUrl)}&tipo=cliente`
    : "/register";

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden py-10">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gold/5 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-md px-4">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gold/10 border border-gold/20 novo:bg-transparent novo:border-transparent mb-4">
            <Logo className="w-8 h-8 text-gold" />
          </div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Studio Manager
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Agenda para profissionais e clientes
          </p>
        </div>

        {/* Card */}
        <div className="bg-surface border border-border rounded-2xl p-8 shadow-2xl space-y-6">
          {/* Banner de aviso se veio do fluxo de agendamento */}
          {isAgendamentoFlow && (
            <div className="p-3.5 rounded-xl bg-gold/10 border border-gold/25 flex items-start gap-3">
              <Calendar className="w-5 h-5 text-gold shrink-0 mt-0.5" />
              <div className="text-xs text-foreground">
                <p className="font-semibold text-gold">Identificação necessária</p>
                <p className="text-muted-foreground mt-0.5">
                  Entre com sua conta de cliente para prosseguir com seu agendamento.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seuemail@exemplo.com"
                {...register("email")} {...ariaErro("campo-erro-email", errors.email)}
                className="w-full px-4 py-3 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
              />
              {errors.email && (
                <ErroCampo id="campo-erro-email" className="mt-1">{errors.email.message}</ErroCampo>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-foreground"
                >
                  Senha
                </label>
                <Link
                  href="/recuperar-senha"
                  className="text-xs text-gold hover:underline font-medium"
                >
                  Esqueci minha senha
                </Link>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...register("password")} {...ariaErro("campo-erro-password", errors.password)}
                className="w-full px-4 py-3 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-sm"
              />
              {errors.password && (
                <ErroCampo id="campo-erro-password" className="mt-1">{errors.password.message}</ErroCampo>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold text-sm transition-all duration-200 bg-gold hover:bg-gold-light text-gold-contraste disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-gold/20"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span role="status">{etapa}</span>
                </>
              ) : (
                "Entrar"
              )}
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Não tem uma conta?{" "}
            <Link
              href={registerLink}
              className="text-gold hover:underline font-medium"
            >
              Criar conta de cliente
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Acesso seguro · Studio Manager
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<EsqueletoAcesso campos={2} />}
    >
      <LoginFormContent />
    </Suspense>
  );
}
