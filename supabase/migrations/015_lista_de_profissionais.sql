-- Studio Manager — Migração 015: Lista pública de profissionais
-- =============================================================================
-- Execute no SQL Editor do Supabase. Pode ser executado mais de uma vez.
--
--   1. perfis.visivel_na_busca: cada profissional pode sair da lista no perfil
--      (padrão: aparecer).
--   2. RPC listar_profissionais: só dados de vitrine. E-mail, WhatsApp e id
--      nunca são devolvidos. Entra na lista quem tem ao menos 1 serviço ativo.
-- =============================================================================

BEGIN;

ALTER TABLE public.perfis
  ADD COLUMN IF NOT EXISTS visivel_na_busca BOOLEAN NOT NULL DEFAULT TRUE;

CREATE OR REPLACE FUNCTION public.listar_profissionais()
RETURNS TABLE (
  codigo_profissional TEXT,
  nome TEXT,
  nome_studio TEXT,
  profissao TEXT,
  profissao_personalizada TEXT,
  categorias TEXT[],
  total_servicos INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.codigo_profissional::TEXT,
    p.nome,
    p.nome_studio,
    p.profissao,
    p.profissao_personalizada,
    ARRAY_AGG(DISTINCT s.categoria ORDER BY s.categoria),
    COUNT(*)::INTEGER
  FROM public.perfis p
  JOIN public.servicos s ON s.user_id = p.id AND s.ativo
  WHERE p.tipo_usuario = 'profissional'
    AND p.visivel_na_busca
    AND p.codigo_profissional IS NOT NULL
  GROUP BY p.id
  ORDER BY LOWER(COALESCE(NULLIF(p.nome_studio, ''), p.nome)), p.id
  LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.listar_profissionais() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.listar_profissionais() TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
