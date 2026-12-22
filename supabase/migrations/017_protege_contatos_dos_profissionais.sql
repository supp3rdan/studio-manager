-- Studio Manager — Migração 017: Protege e-mail e WhatsApp dos profissionais
-- =============================================================================
-- Execute no SQL Editor do Supabase SOMENTE DEPOIS que a versão 0.17.2 do app
-- estiver no ar. Pode ser executado mais de uma vez; se algo falhar, nada muda.
--
-- Antes: a política "perfis_public_read_profissionais" (migration 002) deixava
-- qualquer pessoa, com a chave pública do site, baixar a tabela inteira de
-- profissionais, com e-mail e WhatsApp.
--
-- Depois: cada um lê só o próprio perfil. O resto passa por duas funções:
--   1. profissional_por_codigo: a página pública de UM profissional, pelo
--      código. Inclui o WhatsApp (botão "Conversar"), nunca o e-mail.
--   2. profissionais_do_cliente: contato de quem já atende o cliente logado.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.profissional_por_codigo(p_codigo TEXT)
RETURNS TABLE (
  id UUID,
  tipo_usuario TEXT,
  nome TEXT,
  nome_studio TEXT,
  whatsapp TEXT,
  codigo_profissional TEXT,
  profissao TEXT,
  profissao_personalizada TEXT,
  categorias TEXT[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.tipo_usuario, p.nome, p.nome_studio, p.whatsapp,
         p.codigo_profissional::TEXT, p.profissao, p.profissao_personalizada, p.categorias
  FROM public.perfis p
  WHERE p.codigo_profissional = BTRIM(p_codigo)
    AND p.tipo_usuario = 'profissional';
$$;
REVOKE ALL ON FUNCTION public.profissional_por_codigo(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.profissional_por_codigo(TEXT) TO anon, authenticated;

-- E-mail incluído porque o servidor avisa o profissional quando o cliente
-- cancela ou remarca; só sai para quem tem agendamento com ele.
CREATE OR REPLACE FUNCTION public.profissionais_do_cliente()
RETURNS TABLE (
  id UUID,
  nome TEXT,
  nome_studio TEXT,
  whatsapp TEXT,
  email TEXT,
  codigo_profissional TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.nome, p.nome_studio, p.whatsapp, p.email, p.codigo_profissional::TEXT
  FROM public.perfis p
  WHERE auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.agendamentos a
      WHERE a.user_id = p.id AND a.cliente_user_id = auth.uid()
    );
$$;
REVOKE ALL ON FUNCTION public.profissionais_do_cliente() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profissionais_do_cliente() TO authenticated;

DROP POLICY IF EXISTS "perfis_public_read_profissionais" ON public.perfis;

COMMIT;

NOTIFY pgrst, 'reload schema';

-- Conferência: não pode restar regra de leitura além de "perfis_read_own"
SELECT policyname, qual FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'perfis' AND cmd IN ('SELECT', 'ALL');
