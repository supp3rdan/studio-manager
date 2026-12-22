import { createClient } from "@/lib/supabase/client";
import { aplicarTema, type TemaId } from "@/lib/temas";

/** Salva na conta (acompanha a pessoa em qualquer aparelho) e neste navegador. */
export async function salvarTema(tema: TemaId): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ data: { tema } });
  if (error) throw error;
  aplicarTema(tema);
}
