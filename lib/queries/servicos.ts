import { createClient } from "@/lib/supabase/client";
import type { Servico } from "@/types/database";

export async function getServicos(): Promise<Servico[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("servicos")
    .select("*")
    .eq("user_id", user.id)
    .order("categoria", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function createServico(
  payload: Omit<Servico, "id" | "user_id" | "criado_em" | "atualizado_em">
): Promise<Servico> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("servicos")
    .insert({ ...payload, user_id: user!.id })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Cadastro em lote (tudo ou nada). */
export async function createServicos(
  payloads: Omit<Servico, "id" | "user_id" | "criado_em" | "atualizado_em">[]
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { error } = await supabase
    .from("servicos")
    .insert(payloads.map((p) => ({ ...p, user_id: user.id })));
  if (error) throw error;
}

export async function updateServico(
  id: string,
  payload: Partial<Omit<Servico, "id" | "user_id" | "criado_em" | "atualizado_em">>
): Promise<Servico> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("servicos")
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateDuracaoPadrao(duracao: number): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { error } = await supabase
    .from("servicos")
    .update({ duracao_minutos: duracao })
    .eq("user_id", user.id);

  if (error) throw error;
}

export async function togglePromocao(id: string, ativa: boolean): Promise<Servico> {
  return updateServico(id, { promocao_ativa: ativa });
}

export async function togglePromocaoTodos(ativa: boolean): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { error } = await supabase
    .from("servicos")
    .update({ promocao_ativa: ativa })
    .eq("user_id", user.id)
    .not("preco_promocional", "is", null);

  if (error) throw error;
}

export async function deleteServico(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("servicos").delete().eq("id", id);
  if (error) throw error;
}
