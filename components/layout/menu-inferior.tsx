"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, LayoutGrid, Users } from "lucide-react";
import { usePerfil } from "@/lib/use-perfil";
import { cn } from "@/lib/utils";

const ITENS = [
  { href: "/dashboard", label: "Resumo", icon: BarChart3 },
  { href: "/agendamentos", label: "Agenda", icon: CalendarDays },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/servicos", label: "Serviços", icon: LayoutGrid },
];

/** Atalhos do profissional no celular (não aparece no tema Clássico). */
export function MenuInferior() {
  const pathname = usePathname();
  const perfil = usePerfil();
  if (perfil?.tipo_usuario !== "profissional") return null;

  return (
    <nav
      aria-label="Atalhos"
      className="hidden novo:flex md:novo:hidden shrink-0 justify-around border-t border-border bg-surface px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      {ITENS.map(({ href, label, icon: Icone }) => {
        const ativo = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-0.5 min-w-[64px] py-1 text-xs font-medium",
              ativo ? "text-gold font-semibold" : "text-muted-foreground"
            )}
          >
            <span className={cn("px-3 py-0.5 rounded-xl", ativo && "argila:bg-[#C3CFB7]")}>
              <Icone className="w-[22px] h-[22px]" />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
