-- Studio Manager — Migração 016: Contas de teste fora da lista pública
-- =============================================================================
-- Execute no SQL Editor do Supabase. Pode ser executado mais de uma vez.
--
-- Contas marcadas em `contas_teste` só aparecem em listar_profissionais() para
-- quem também está logado em uma conta de teste. Visitantes e usuários reais
-- não as veem. O link direto (/p/CODIGO) continua funcionando.
--
-- Marcar outra conta (profissional ou cliente):
--   INSERT INTO public.contas_teste (user_id)
--   SELECT id FROM auth.users WHERE email = 'email@exemplo.com'
--   ON CONFLICT DO NOTHING;
-- Desmarcar:
--   DELETE FROM public.contas_teste
--   WHERE user_id = (SELECT id FROM auth.users WHERE email = 'email@exemplo.com');
-- =============================================================================

BEGIN;

-- Tabela própria (e não coluna em perfis) para ninguém conseguir ler a marcação
-- nem se marcar sozinho: RLS ligado e nenhuma política.
CREATE TABLE IF NOT EXISTS public.contas_teste (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
ALTER TABLE public.contas_teste ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.contas_teste FROM PUBLIC, anon, authenticated;

-- As contas são marcadas pelo comando do cabeçalho, direto no SQL Editor.
-- Não registre nomes ou e-mails reais aqui: o repositório é público.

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
    AND (
      NOT EXISTS (SELECT 1 FROM public.contas_teste t WHERE t.user_id = p.id)
      OR EXISTS (SELECT 1 FROM public.contas_teste t WHERE t.user_id = auth.uid())
    )
  GROUP BY p.id
  ORDER BY LOWER(COALESCE(NULLIF(p.nome_studio, ''), p.nome)), p.id
  LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.listar_profissionais() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.listar_profissionais() TO anon, authenticated;

COMMIT;

-- Conferência: contas marcadas no momento
SELECT p.nome, p.codigo_profissional
FROM public.contas_teste t
JOIN public.perfis p ON p.id = t.user_id
ORDER BY p.nome;
