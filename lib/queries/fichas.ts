import { createClient } from "@/lib/supabase/client";
import type { FichaCliente } from "@/types/database";

export type FichaPayload = Omit<FichaCliente, "user_id" | "criado_em" | "atualizado_em">;

export async function getFicha(clienteId: string): Promise<FichaCliente | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("fichas_clientes")
    .select("*")
    .eq("cliente_id", clienteId)
    .maybeSingle();
  if (error) throw error;
  return data as FichaCliente | null;
}

export async function salvarFicha(payload: FichaPayload): Promise<FichaCliente> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");
  const { data, error } = await supabase
    .from("fichas_clientes")
    .upsert({ ...payload, user_id: user.id }, { onConflict: "cliente_id" })
    .select()
    .single();
  if (error) throw error;
  return data as FichaCliente;
}

export async function excluirFicha(clienteId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("fichas_clientes").delete().eq("cliente_id", clienteId);
  if (error) throw error;
}
