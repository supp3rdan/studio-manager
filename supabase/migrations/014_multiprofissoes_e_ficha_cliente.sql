-- Studio Manager — Migração 014: Várias profissões, categorias livres e ficha do cliente
-- =============================================================================
-- Execute no SQL Editor do Supabase. Pode ser executado mais de uma vez e roda
-- dentro de uma transação: se algo falhar, nada é alterado.
--
-- Quem já está cadastrado continua igual: `profissao` fica NULL, que o app trata
-- como o modelo original (Cílios, Sobrancelhas e Depilação).
--
-- O que muda:
--   1. perfis: profissao, profissao_personalizada e categorias.
--   2. servicos.categoria deixa de ser ENUM e passa a TEXT (categorias livres).
--   3. O cadastro grava a profissão; massoterapeuta já começa com 15 min de
--      intervalo entre sessões.
--   4. RPC renomear_categoria (serviços + lista, em uma única transação).
--   5. Tabela fichas_clientes: dados de saúde, visíveis só ao dono.
-- =============================================================================

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'perfis' AND column_name = 'agenda_buffer_min'
  ) THEN
    RAISE EXCEPTION 'Execute antes a migration 013 (expediente, lembretes e lista de espera).';
  END IF;
END $$;

-- ── 1. Profissão e categorias no perfil ─────────────────────────────────────
ALTER TABLE public.perfis
  ADD COLUMN IF NOT EXISTS profissao TEXT,
  ADD COLUMN IF NOT EXISTS profissao_personalizada TEXT,
  ADD COLUMN IF NOT EXISTS categorias TEXT[]; -- NULL = categorias padrão da profissão

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'perfis_profissao_chk') THEN
    ALTER TABLE public.perfis ADD CONSTRAINT perfis_profissao_chk
      CHECK (profissao ~ '^[a-z_]{2,40}$');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'perfis_profissao_personalizada_chk') THEN
    ALTER TABLE public.perfis ADD CONSTRAINT perfis_profissao_personalizada_chk
      CHECK (char_length(profissao_personalizada) <= 60);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'perfis_categorias_chk') THEN
    ALTER TABLE public.perfis ADD CONSTRAINT perfis_categorias_chk
      CHECK (cardinality(categorias) <= 40);
  END IF;
END $$;

-- ── 2. Categorias livres nos serviços (valores atuais são preservados) ──────
DO $$
BEGIN
  IF (SELECT data_type FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'servicos' AND column_name = 'categoria') <> 'text' THEN
    ALTER TABLE public.servicos ALTER COLUMN categoria TYPE TEXT USING categoria::TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'servicos_categoria_chk') THEN
    ALTER TABLE public.servicos ADD CONSTRAINT servicos_categoria_chk
      CHECK (char_length(btrim(categoria)) BETWEEN 1 AND 40);
  END IF;
END $$;

-- ── 3. Cadastro grava a profissão ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tipo TEXT := COALESCE(NEW.raw_user_meta_data->>'tipo_usuario', 'profissional');
  v_codigo VARCHAR(4) := NULL;
  v_profissao TEXT := NULL;
  v_personalizada TEXT := NULL;
BEGIN
  IF v_tipo = 'profissional' THEN
    v_codigo := public.generate_unique_codigo_profissional();
    v_profissao := NEW.raw_user_meta_data->>'profissao';
    -- Valor inválido nunca pode impedir o cadastro
    IF v_profissao !~ '^[a-z_]{2,40}$' THEN
      v_profissao := NULL;
    END IF;
    IF v_profissao = 'outro' THEN
      v_personalizada := NULLIF(LEFT(BTRIM(NEW.raw_user_meta_data->>'profissao_personalizada'), 60), '');
    END IF;
  END IF;

  INSERT INTO public.perfis (
    id, tipo_usuario, nome, whatsapp, nome_studio, codigo_profissional, email,
    profissao, profissao_personalizada, agenda_buffer_min
  ) VALUES (
    NEW.id,
    v_tipo,
    COALESCE(NEW.raw_user_meta_data->>'nome', SPLIT_PART(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'whatsapp',
    NEW.raw_user_meta_data->>'nome_studio',
    v_codigo,
    NEW.email,
    v_profissao,
    v_personalizada,
    CASE WHEN v_profissao = 'massoterapeuta' THEN 15 ELSE 0 END
  )
  ON CONFLICT (id) DO UPDATE SET
    tipo_usuario = EXCLUDED.tipo_usuario,
    nome = CASE WHEN public.perfis.nome = '' THEN EXCLUDED.nome ELSE public.perfis.nome END,
    codigo_profissional = COALESCE(public.perfis.codigo_profissional, EXCLUDED.codigo_profissional),
    email = EXCLUDED.email,
    atualizado_em = NOW();

  RETURN NEW;
END;
$$;

-- Quem se cadastrou pela tela nova antes desta migration ser executada
UPDATE public.perfis p
SET profissao = u.raw_user_meta_data->>'profissao',
    profissao_personalizada = CASE WHEN u.raw_user_meta_data->>'profissao' = 'outro'
      THEN NULLIF(LEFT(BTRIM(u.raw_user_meta_data->>'profissao_personalizada'), 60), '') END
FROM auth.users u
WHERE u.id = p.id
  AND p.tipo_usuario = 'profissional'
  AND p.profissao IS NULL
  AND u.raw_user_meta_data->>'profissao' ~ '^[a-z_]{2,40}$';

-- ── 4. Renomear categoria ───────────────────────────────────────────────────
-- SECURITY INVOKER: as políticas RLS de servicos e perfis continuam valendo.
CREATE OR REPLACE FUNCTION public.renomear_categoria(p_de TEXT, p_para TEXT, p_categorias TEXT[])
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Não autenticado.' USING ERRCODE = '28000';
  END IF;
  UPDATE public.servicos SET categoria = p_para
  WHERE user_id = auth.uid() AND categoria = p_de;
  UPDATE public.perfis SET categorias = p_categorias
  WHERE id = auth.uid();
END;
$$;
REVOKE ALL ON FUNCTION public.renomear_categoria(TEXT, TEXT, TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.renomear_categoria(TEXT, TEXT, TEXT[]) TO authenticated;

-- ── 5. Ficha do cliente (dados de saúde: acesso só do profissional dono) ────
CREATE TABLE IF NOT EXISTS public.fichas_clientes (
  cliente_id       UUID PRIMARY KEY REFERENCES public.clientes(id) ON DELETE CASCADE,
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  queixa           TEXT CHECK (char_length(queixa) <= 1000),
  areas            TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(areas) <= 30),
  pressao          TEXT CHECK (pressao IN ('Leve', 'Média', 'Forte')),
  pontos_atencao   TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(pontos_atencao) <= 30),
  alergias         TEXT CHECK (char_length(alergias) <= 1000),
  medicamentos     TEXT CHECK (char_length(medicamentos) <= 1000),
  observacoes      TEXT CHECK (char_length(observacoes) <= 4000),
  consentimento_em TIMESTAMPTZ NOT NULL, -- cliente autorizou o registro (LGPD)
  criado_em        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_fichas_clientes_user ON public.fichas_clientes(user_id);

ALTER TABLE public.fichas_clientes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "fichas_clientes_own" ON public.fichas_clientes;
CREATE POLICY "fichas_clientes_own" ON public.fichas_clientes
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.clientes c WHERE c.id = cliente_id AND c.user_id = auth.uid())
  );
REVOKE ALL ON public.fichas_clientes FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fichas_clientes TO authenticated;

DROP TRIGGER IF EXISTS fichas_clientes_updated_at ON public.fichas_clientes;
CREATE TRIGGER fichas_clientes_updated_at
  BEFORE UPDATE ON public.fichas_clientes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMIT;

-- Faz a API do Supabase enxergar as colunas novas na hora
NOTIFY pgrst, 'reload schema';
