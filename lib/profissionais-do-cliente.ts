import type { SupabaseClient } from "@supabase/supabase-js";

export interface ProfissionalDoCliente {
  id: string;
  nome: string;
  nome_studio: string | null;
  whatsapp: string | null;
  email: string | null;
  codigo_profissional: string | null;
}

/** Contato dos profissionais com quem o cliente logado tem agendamento. */
export async function getProfissionaisDoCliente(
  supabase: SupabaseClient,
  ids: string[]
): Promise<ProfissionalDoCliente[]> {
  const { data, error } = await supabase.rpc("profissionais_do_cliente");
  if (!error) return ((data as ProfissionalDoCliente[]) ?? []).filter((p) => ids.includes(p.id));

  // Migration 017 pendente: consulta direta, como antes
  if (error.code === "PGRST202") {
    const antigo = await supabase
      .from("perfis")
      .select("id, nome, nome_studio, whatsapp, email, codigo_profissional")
      .in("id", ids);
    return (antigo.data as ProfissionalDoCliente[] | null) ?? [];
  }
  console.error("[profissionais_do_cliente]:", error);
  return [];
}
