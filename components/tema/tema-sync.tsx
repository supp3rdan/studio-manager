"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { aplicarTema, temaDoUsuario } from "@/lib/temas";

/** Aplica o tema salvo na conta de quem está logado. Visitantes não carregam nada. */
export function TemaSync() {
  const pathname = usePathname();
  useEffect(() => {
    if (!/(^|; )sb-[^=]*auth-token/.test(document.cookie)) return;
    let ativo = true;
    import("@/lib/supabase/client")
      .then(({ createClient }) => createClient().auth.getSession())
      .then(({ data }) => {
        const user = data.session?.user;
        if (!ativo || !user) return;
        const tema = temaDoUsuario(user);
        if (document.documentElement.dataset.tema !== tema) aplicarTema(tema);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [pathname]);
  return null;
}
