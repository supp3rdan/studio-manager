"use client";

import { Logo } from "@/components/tema/logo";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ListaProfissionais } from "@/components/publico/lista-profissionais";
import { getProfissionalByCodigo } from "@/lib/queries/perfis";

export default function BuscarProfissionalPage() {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const cleanCode = codigo.replace(/\D/g, "");
    if (cleanCode.length !== 4) {
      toast.error("O código do profissional deve ter 4 dígitos numéricos.");
      return;
    }

    setIsLoading(true);
    try {
      const prof = await getProfissionalByCodigo(cleanCode);
      if (!prof) {
        toast.error(`Profissional com código #${cleanCode} não encontrado.`);
        return;
      }

      router.push(`/p/${cleanCode}`);
    } catch {
      toast.error("Erro ao verificar código");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    setCodigo(digits);
    if (digits.length === 4) {
      // Auto submit when 4 digits are entered
      setTimeout(() => {
        setIsLoading(true);
        getProfissionalByCodigo(digits)
          .then((prof) => {
            if (prof) {
              router.push(`/p/${digits}`);
            } else {
              toast.error(`Profissional com código #${digits} não encontrado.`);
            }
          })
          .catch(() => {
            toast.error("Erro ao verificar código.");
          })
          .finally(() => {
            setIsLoading(false);
          });
      }, 200);
    }
  };

  // Código digitado na página inicial (/buscar?codigo=1234)
  const codigoDaUrlLido = useRef(false);
  useEffect(() => {
    if (codigoDaUrlLido.current) return;
    codigoDaUrlLido.current = true;
    const daUrl = new URLSearchParams(window.location.search).get("codigo");
    if (daUrl) handleInputChange(daUrl);
    // só na abertura da página
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center bg-background relative overflow-hidden px-4 py-8">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gold/5 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-lg">
        {/* Back navigation */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Link>
        </div>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gold/10 border border-gold/20 novo:bg-transparent novo:border-transparent mb-4">
            <Logo className="w-8 h-8 text-gold" />
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            Encontre seu profissional
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Use o código de 4 números ou escolha na lista
          </p>
        </div>

        {/* Card */}
        <div className="bg-surface border border-border rounded-2xl p-6 shadow-2xl text-center space-y-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="codigo"
                className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3"
              >
                Código de 4 dígitos
              </label>

              <div className="relative flex justify-center">
                <input
                  id="codigo"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  placeholder="0000"
                  value={codigo}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className="w-48 text-center text-3xl font-mono font-black tracking-[0.5em] px-4 py-3 rounded-2xl bg-background border-2 border-gold/40 text-gold placeholder:text-muted-foreground/30 focus:outline-none focus:ring-4 focus:ring-gold/20 focus:border-gold transition-all"
                />
              </div>

              <p className="text-xs text-muted-foreground mt-3">
                Exemplo: se o seu profissional forneceu o código <strong>4821</strong>, digite acima.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading || codigo.length !== 4}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-semibold text-sm transition-all duration-200 bg-gold hover:bg-gold-light text-gold-contraste disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-gold/20"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Localizando profissional...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Acessar Página de Agendamento
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <Link href="/register" className="hover:text-gold transition-colors">
              Criar uma conta
            </Link>
            <span>·</span>
            <Link href="/login" className="hover:text-gold transition-colors">
              Já sou cadastrado
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <ListaProfissionais />
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          Studio Manager · Conectando você aos melhores profissionais
        </p>
      </div>
    </div>
  );
}

