import { createClient } from "@/lib/supabase/client";
import { normalizarFaixa, type FaixaExibicao } from "@/lib/agenda-dia";

/**
 * Preferência visual do calendário, guardada nos metadados da conta
 * (auth.users.user_metadata): acompanha a profissional em qualquer aparelho e
 * não altera os horários oferecidos às clientes (isso é o expediente).
 */
export async function getFaixaExibicao(): Promise<FaixaExibicao> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return normalizarFaixa(user?.user_metadata?.agenda_exibicao);
}

export async function salvarFaixaExibicao(faixa: FaixaExibicao): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({
    data: { agenda_exibicao: { inicio: faixa.inicio, fim: faixa.fim } },
  });
  if (error) throw error;
}
