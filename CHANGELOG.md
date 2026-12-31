# 📋 Changelog — Studio Manager

Todas as mudanças significativas do projeto são documentadas aqui.

> Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/)

---

## [0.18.1] — Dezembro 2026 — Cores de status

> Sem migration.

#### Alterado
- Concluído passa a verde, igual nos quatro visuais. Confirmado passa a roxo, para não se confundir com ele. Agendado (azul), Cancelado (vermelho) e Não Compareceu (laranja) seguem iguais.
- Vale para lista, calendário, agenda do dia, histórico, telas do cliente, painel e relatório em PDF.

---

## [0.18.0] — Dezembro 2026 — Percepção de velocidade

> Sem migration.

#### Adicionado
- **Campos tolerantes:** telefone (`CampoTelefone`) e preço (`CampoMoeda`) aceitam qualquer formato digitado ou colado; a busca de clientes ignora acento e pontuação. O telefone é salvo só com dígitos.
- **Validação ao sair do campo**, com a mensagem junto dele e anunciada pelo leitor de tela.
- **Essencial primeiro:** pagamento, dados já preenchidos, observações e preço promocional ficam em seções que abrem com um toque (`Expansivel`).
- **Padrões:** o agendamento do cliente abre no primeiro dia com vaga da semana e com a última forma de pagamento usada no aparelho.
- **Esqueletos** na página pública, lista de profissionais, horários, agenda do dia, acesso e troca de página. O painel e a página pública mostram cada parte assim que chega.
- **Espera com prazo** (`Espera`): estimativa pela média do aparelho e aviso quando passa do normal.
- **Resposta imediata:** status e promoção mudam na hora e são desfeitos se o servidor falhar (`lib/otimista.ts`); todo botão tem estado pressionado e as exclusões mostram que estão em andamento.
- Respeita `prefers-reduced-motion`.

#### Corrigido
- Falha ao buscar horários aparecia como "Nenhum horário disponível".
- Editar um agendamento trocava o valor combinado pelo preço da tabela.
- Bloqueio recorrente sem o dia da semana não salvava nem explicava o motivo.
- Telefone de cliente era salvo com pontuação, o que duplicava o cadastro quando a pessoa agendava pelo link.

---

## [0.17.4] — Dezembro 2026 — Relatório em PDF

#### Alterado
- O relatório leva o nome do negócio (ou do profissional) no lugar de "Studio Manager", inclusive no rodapé e no nome do arquivo, e usa as cores do visual escolhido.
- Mostra o período, o filtro aplicado e o WhatsApp formatado; a coluna de observações some quando está vazia.

#### Corrigido
- Status aparecia escrito duas vezes; o símbolo do logo saía quebrado; da segunda página em diante o fundo ficava branco com letra branca.

---

## [0.17.3] — Dezembro 2026 — Login e painel

> Sem migration.

#### Segurança
- `?next=` no login, no cadastro, no middleware e no `/api/auth/callback` só aceita caminhos do próprio site (`lib/caminho-seguro.ts`).

#### Corrigido
- Gráfico de faturamento repetia e pulava meses nos dias 29 a 31, e jogava atendimentos da noite do último dia para o mês seguinte.
- Horários que o profissional marcou como cliente de outro entravam na agenda e no faturamento dele.
- Falha ao carregar o painel aparecia como R$ 0,00; agora mostra o erro.

---

## [0.17.2] — Dezembro 2026 — Proteção dos contatos

> **Requer a migration `017_protege_contatos_dos_profissionais.sql`, executada DEPOIS deste deploy.**

#### Segurança
- A tabela `perfis` deixou de ser pública: antes, a chave do site permitia listar e-mail e WhatsApp de todos os profissionais. A página pública usa a RPC `profissional_por_codigo` (sem e-mail) e a área do cliente usa `profissionais_do_cliente`.

#### Corrigido
- Avisos de cancelamento e remarcação ao profissional dependiam de uma relação inexistente entre `agendamentos` e `perfis`.

---

## [0.17.1] — Dezembro 2026

#### Corrigido
- Atalhos do rodapé ficavam cobertos pela barra do navegador no celular.

---

## [0.17.0] — Dezembro 2026 — Visual à escolha

> Sem migration: a escolha fica em `user_metadata.tema`.

#### Adicionado
- **Quatro visuais** em Menu → Aparência: Clássico (o original), Argila, Esmalte e Sérum. Cada um tem logo, cores, fontes e formas próprias. A troca recarrega o app e acompanha a conta em qualquer aparelho.
- Contas criadas antes de 23/12/2026 continuam no Clássico até trocarem. Visitantes e contas novas começam no Argila (`TEMA_PADRAO` em `lib/temas.ts`).
- Nos visuais novos: atalhos fixos embaixo no celular, esmalte por categoria (Esmalte) e frascos que mostram a ocupação do dia e o faturamento (Sérum).

#### Interno
- Cores fixas viraram variáveis em `app/temas.css`. Os componentes usam os tokens `text-gold`, `bg-gold`, `text-gold-contraste` e `bg-realce`; não use mais cores em hexadecimal nos componentes.

---

## [0.16.1] — Dezembro 2026 — Contas de teste fora da lista

> **Requer a migration `016_contas_de_teste.sql`.** Não muda o código do app.

#### Alterado
- Contas marcadas na tabela `contas_teste` só aparecem na lista de profissionais para outras contas de teste.

---

## [0.16.0] — Dezembro 2026 — Lista de profissionais

> **Requer a migration `015_lista_de_profissionais.sql`.** Antes dela, a tela de busca continua só com o código.

#### Adicionado
- **Lista de profissionais em `/buscar`**, com busca por nome, profissão ou serviço e filtro por profissão. Aparece quem tem ao menos um serviço ativo; a RPC não devolve e-mail nem WhatsApp.
- **Opção no perfil** para não aparecer na lista.

#### Corrigido
- O código digitado na página inicial se perdia ao tocar em "Buscar".
- A página inicial ficava cortada na lateral em telas de celular.

---

## [0.15.0] — Dezembro 2026 — Várias profissões

> **Requer a migration `014_multiprofissoes_e_ficha_cliente.sql`.** O app continua funcionando antes dela, só que sem as novidades.

#### Adicionado
- **Profissão no cadastro e no perfil:** massoterapeuta, barbeiro, cabeleireiro, manicure, cílios e sobrancelhas, esteticista, podólogo, maquiador, tatuador, personal trainer ou outra (texto livre). Catálogo em `lib/profissoes.ts`. Cadastros antigos ficam como estavam.
- **Categorias livres:** cada profissional adiciona, renomeia ou remove as suas em Serviços → Categorias. `servicos.categoria` passou de ENUM para TEXT.
- **Modelos de serviços** por profissão, com duração sugerida, para cadastrar vários de uma vez.
- **Massoterapia:** 15 minutos de intervalo entre sessões para novos cadastros e ficha do cliente (regiões, pressão, pontos de atenção, alergias, medicamentos e anotações), com aviso ao agendar. A ficha exige autorização do cliente e só o profissional dono a acessa (RLS). Esteticista e podólogo têm uma versão básica.
- **Endereço** no agendamento público quando o atendimento é a domicílio.

#### Alterado
- Textos que falavam só de estúdio de beleza agora servem para qualquer profissão; o nome do local acompanha a profissão.

---

## [0.14.0] — Dezembro 2026 — Calendário por dia e faixa de horas

> Sem migration: não é preciso executar nada no Supabase.

#### Adicionado
- **Faixa de horas do calendário:** a profissional escolhe de que hora a que hora a grade aparece (padrão 07:00–22:00). Fica salva na conta (`user_metadata.agenda_exibicao`) e não muda os horários oferecidos às clientes. Agendamentos fora da faixa continuam aparecendo.
- **Visão por dia:** tocar em um dia mostra os horários dele, com filtros Todos, Livres, Reservados e Indisponíveis. Os livres vêm da mesma RPC usada pela cliente (`horarios_disponiveis_publico`).

#### Corrigido
- No celular, a coluna de horas sumia ao rolar a semana para o lado; agora fica fixa.
- **Horários livres desatualizados:** o Next guardava em cache as consultas ao Supabase em `/api/horarios-disponiveis` e nas RPCs de sistema (lista de espera e cron), podendo mostrar horário ocupado como livre. Agora usam `cache: "no-store"`.

---

## [0.13.0] — Novembro 2026 — Lembretes, expediente, remarcação pela cliente e lista de espera

### Migration 013 — `013_expediente_lembretes_lista_espera.sql`

> ⚠️ **Ordem de implantação:** rode a migration 013 **antes** do merge. Depois copie o `cron_secret` para a variável `CRON_SECRET` na Vercel e faça o merge.
>
> **Sem domínio verificado na Resend** (remetente `@resend.dev`), nenhum e-mail é enviado para clientes — a Resend só entrega no e-mail dono da conta. Nesse modo, a confirmação de presença é pedida pelo **WhatsApp** (com link) e a lista de espera avisa **dentro do app**. Os e-mails para a profissional continuam. Se um dia `RESEND_FROM_EMAIL` usar um domínio verificado, os e-mails para clientes voltam a funcionar sem mudar código.

#### Adicionado
- **Confirmação de presença com link:** cada agendamento tem um link `/a/[token]` em que a cliente confirma com um clique (status `Agendado` → `Confirmado`) ou vai para remarcar. Colunas `token_publico`, `lembrete_enviado_em` (= confirmação pedida), `confirmado_em`; trigger zera ambas quando a data muda.
- **Tela de agendamentos:** filtro e aviso "Aguardando confirmação" (próximas 48h) e botão de WhatsApp que abre a conversa com mensagem pronta **incluindo o link de confirmação**; marca "confirmação pedida".
- **Lembrete por e-mail** (cron diário 09:00 de Manaus, `vercel.json`): só é enviado com domínio verificado na Resend. Sem isso, o cron apenas varre a lista de espera.
- **Expediente por profissional:** dias, horário de início/fim por dia, intervalo entre horários (10–60 min) e intervalo entre atendimentos (limpeza). Tabela `expedientes`, colunas `perfis.agenda_intervalo_min` / `agenda_buffer_min`, RPC `salvar_expediente`. Sem configuração, vale o padrão anterior (07:00–22:30, a cada 30 min).
- **Agendamento manual com checagem de conflito:** o formulário do profissional consulta `conflitos_agenda` (outros agendamentos, bloqueios e expediente) e oferece **Encaixar mesmo assim**.
- **Remarcação pela cliente** (mín. 2h de antecedência): botão em `/cliente/agendamentos`, rota `POST /api/agendamentos/[id]/reagendar`, RPC `reagendar_agendamento_cliente`; e-mail para cliente e profissional.
- **Lista de espera:** quando o dia está lotado a cliente entra na fila (`entrar_lista_espera`); ao liberar horário (cancelamento, falta, exclusão, remarcação) as entradas do dia viram **vaga aberta** — a cliente vê o aviso em "Meus Agendamentos" e a profissional recebe um toast e tem botão de WhatsApp com o link de agendamento. Varredura diária no cron. (E-mail só com domínio verificado.)
- RPCs de sistema `sm_*` autorizadas pelo `CRON_SECRET` (guardado em `sm_config`), sem precisar da service role key.

#### Corrigido (Resend)
- Remetente padrão `agendamentos@resend.dev` não existe no modo de teste da Resend; agora `onboarding@resend.dev`. Sem domínio verificado, e-mails para clientes são pulados (`podeEnviarParaClientes()`), em vez de falhar com 403.
- Cabeçalho `User-Agent` (a Resend recusa requisições sem ele) e `Idempotency-Key` nos envios em lote.
- E-mails eram disparados sem `await` depois da resposta; na Vercel a função pode ser congelada antes do envio. Agora as rotas aguardam o envio.
- Botões de WhatsApp nos e-mails não tinham o código do país (55).
- O modal de reagendamento sempre usava 30 min de duração (o select não trazia `duracao_minutos`).
- Middleware preserva o destino (`?next=`) ao mandar para o login.

---

## [0.12.0] — Novembro 2026 — Segurança e integridade da agenda

### Migration 012 — `012_seguranca_agendamentos.sql`

> ⚠️ **Ordem de implantação:** primeiro faça o deploy desta versão (merge na `main`), depois execute a migration 012 no SQL Editor do Supabase. O código novo funciona com o banco antigo e com o novo; o inverso não é verdade.

#### Segurança
- **Agendamento sem duplicidade:** `criar_agendamento_publico` agora valida, dentro do banco e com lock por profissional (`pg_advisory_xact_lock`), conflito com outros agendamentos, bloqueios de horário/dia, horários no passado e fora da grade (07:00–22:00, a cada 30 min, término até 22:30). Conflito retorna HTTP **409**.
- **Identidade pela sessão:** as RPCs `criar_agendamento_publico`, `cancelar_agendamento_cliente` e `reagendar_agendamento` usam `auth.uid()`; os parâmetros de id de usuário foram mantidos só por compatibilidade e são ignorados. `criar_agendamento_publico` deixou de ser executável por `anon`.
- **Reagendamento** valida conflito com outros agendamentos do profissional e impede datas no passado.
- **RLS:** removidas as políticas `agendamentos_insert_publico` e `clientes_insert_publico` (INSERT irrestrito) e `indisponibilidades_select_publico` (leitura pública dos bloqueios).
- **API `POST /api/agendamentos/publico`:** identifica a cliente pelo cookie de sessão (não mais pelo `cliente_user_id` do corpo), valida o corpo com Zod e não tem mais o fallback de INSERT direto nas tabelas (que também ignorava o preço promocional). Não devolve mais o e-mail do profissional ao navegador.
- **Sem `SUPABASE_SERVICE_ROLE_KEY`:** as rotas de API usam apenas a chave anon + RPCs. A variável pode ser removida da Vercel.
- **E-mails:** campos digitados por usuários são escapados antes de entrar no HTML (evita injeção de HTML/links falsos); assuntos sem quebras de linha.
- **Next.js 14.2.16 → 14.2.35** (correções de segurança, incluindo bypass de middleware).

#### Otimização e manutenção
- Nova RPC `horarios_disponiveis_publico` como **fonte única** do cálculo de horários livres; `get_horarios_disponiveis` passa a delegar para ela. A API `/api/horarios-disponiveis` só chama a RPC (o fallback temporário para o cálculo antigo foi removido após a migration 012 ser aplicada em produção).
- Corrige `get_horarios_disponiveis`: as migrations 006 e 011 falhavam com *"cannot change return type of existing function"* quando a versão da 004 existia; a 012 remove todas as versões antes de recriar.
- Horários passados são filtrados no servidor (fuso de Manaus); o front deixou de filtrar pelo fuso do aparelho.
- Em caso de erro, o front não mostra mais a grade inteira como "livre".
- Índices: `agendamentos (user_id, data_hora)`, `agendamentos (cliente_user_id)`, `indisponibilidades (user_id)`, `clientes (user_id, whatsapp)`.
- Erros das RPCs mapeados para status HTTP (`lib/api-errors.ts`); URL do Supabase centralizada em `lib/supabase/url.ts`.
- `tsconfig.tsbuildinfo` removido do repositório; CI no GitHub Actions (lint, typecheck e build).

---

## [0.11.0] — Novembro 2026 — Fuso horário padrão de Manaus / AM (America/Manaus, UTC-4)

### Migration 011 — `011_fuso_horario_manaus.sql`

#### Alterado
- **Fuso horário do sistema:** Todo o sistema agora opera estritamente no fuso horário de **Manaus/AM (`America/Manaus`, UTC-4, sem horário de verão)**.
- **`lib/utils.ts`:**
  - `TIMEZONE_DEFAULT` atualizado para `"America/Manaus"`.
  - `TIMEZONE_OFFSET` definido como `"-04:00"`.
  - `formatDate`, `formatTime` e `formatDateTime` agora convertem datas e horas para `America/Manaus` usando `Intl.DateTimeFormat` nativo (funciona independente do fuso do dispositivo ou do servidor Vercel).
  - Adicionadas funções auxiliares `getManausDateString`, `getManausHour` e `toManausISO` (gera timestamps UTC correspondentes ao horário selecionado em Manaus com offset `-04:00`).
- **`app/api/horarios-disponiveis/route.ts`:**
  - Fuso horário configurado para `America/Manaus`.
  - Ranges de busca de agendamentos e indisponibilidades ajustados para offset `-04:00`.
- **Formulários e Modais (`agendamento-form.tsx`, `agendamento-modal.tsx`, `reagendamento-modal.tsx`, `indisponibilidade-modal.tsx`):**
  - Criação e reagendamento agora geram timestamps explicitamente no fuso de Manaus (`toManausISO`).
- **Calendário Semanal (`calendario-semanal.tsx`):**
  - Mapeamento de colunas por dia e hora alinhados ao fuso de Manaus.
- **Relatório PDF e E-mails (`lib/pdf-report.ts`, `lib/email.ts`):**
  - Confirmações de agendamento, cancelamento e relatórios em PDF formatados no horário oficial de Manaus.
- **Migration 011 (`011_fuso_horario_manaus.sql`):**
  - Atualização da RPC `get_horarios_disponiveis` no Supabase com `AT TIME ZONE 'America/Manaus'`.

---

## [0.10.0] — Novembro 2026 — Cancelamento pelo cliente, reagendamento, calendário semanal e e-mail de cancelamento

### Migration 010 — `010_cancelamento_cliente_e_reagendamento.sql`

> ⚠️ **Execute manualmente no SQL Editor do Supabase antes de usar as features de cancelamento e reagendamento.**

#### Adicionado
- **RPC `cancelar_agendamento_cliente(ag_id, cliente_user_id)`** (SECURITY DEFINER) — cancela agendamento do próprio cliente; valida que o agendamento pertence ao cliente, que o status é Agendado/Confirmado e que faltam mais de 2h para o horário. Libera o slot automaticamente.
- **RPC `reagendar_agendamento(ag_id, prof_user_id, nova_data_hora)`** (SECURITY DEFINER) — permite ao profissional alterar data/hora de um agendamento existente mantendo todos os outros dados. Bloqueia reagendamento de Concluído/Cancelado/Não Compareceu.
- **Botão "Cancelar" na tela do cliente** (`/cliente/agendamentos`) — aparece apenas para agendamentos Agendado/Confirmado com mais de 2h de antecedência. AlertDialog de confirmação com detalhes do agendamento. Exibe aviso para contato via WhatsApp quando dentro da janela de 2h.
- **Banner de política de cancelamento** no topo da tela do cliente (aviso gold sobre a regra de 2h).
- **Modal de Reagendamento** (`ReagendamentoModal`) — botão Reagendar (ícone RefreshCw) em cada agendamento elegível na tela do profissional. Carrega slots disponíveis da data selecionada. Atualiza o agendamento sem perder serviço, cliente ou valor.
- **Vista Calendário Semanal** (`CalendarioSemanal`) — toggle Lista/Calendário no header de `/agendamentos`. Grid 7 dias × 15h (07h–22h) com agendamentos posicionados no horário certo e coloridos por status. Navegação prev/next semana.
- **`notificarCancelamento`** em `lib/email.ts` — envia e-mail para cliente (confirmação de cancelamento + botão WhatsApp da profissional) e para profissional (aviso de cancelamento + botão WhatsApp do cliente). Usa Resend se `RESEND_API_KEY` estiver configurada; faz mock estruturado no console caso contrário.
- **API `POST /api/agendamentos/[id]/cancelar`** — endpoint autenticado que valida sessão, chama RPC e dispara notificação de cancelamento em background.

#### Modificado
- `lib/queries/perfis.ts` → `getAgendamentosDoCliente` agora inclui `email` no select de perfis de profissionais (necessário para notificação de cancelamento).

---

## [0.9.0] — Novembro 2024 — Login obrigatório e horários mais limpos

### Migration 009 — `009_agendamentos_ocupados_e_login_obrigatorio.sql`

#### Adicionado
- RPC `get_agendamentos_ocupados(prof_id, data)` — retorna horários com agendamentos ativos (status ≠ Cancelado/Não Compareceu) para um profissional em uma data
- Modal de autenticação no portal público: cliente não logado é redirecionado para login/cadastro antes de agendar

#### Corrigido
- Horários com agendamentos "aguardando confirmação" (status = Agendado) agora também são ocultados para novos clientes
- Horários bloqueados por indisponibilidade não aparecem mais no seletor de horários

---

## [0.8.0] — Novembro 2024 — Leitura pública de serviços via RPC

### Migration 008 — `008_fix_servicos_publico_rls.sql`

#### Adicionado
- RPC `get_servicos_do_profissional(user_id UUID)` (SECURITY DEFINER) — retorna serviços ativos de um profissional específico sem vazar dados de outros profissionais

#### Corrigido
- Bug: clientes não conseguiam ver os serviços do profissional para agendar (causado pela remoção da política pública na migration 007)

---

## [0.7.0] — Novembro 2024 — Correção de RLS e duração de serviços

### Migration 007 — `007_fix_servicos_rls_e_duracao.sql`

#### Corrigido
- Bug: serviços de outros profissionais apareciam na lista do profissional logado
- Bug: serviço continuava aparecendo após exclusão (problema de cache/política RLS)
- Removida política `servicos_public_read` que causava vazamento entre profissionais

#### Alterado
- Duração padrão dos serviços de categoria **Cílios**: 30 → **60 minutos**
- Duração padrão dos serviços de categoria **Depilação**: 30 → **60 minutos**

---

## [0.6.0] — Novembro 2024 — Horários de 07h às 22h

### Migration 006 — `006_horarios_07_as_22.sql`

#### Alterado
- Janela de atendimento atualizada: **07h00 às 22h00** (era 08h às 17h)
- Slots gerados a cada 30 minutos dentro desse intervalo
- Último slot possível termina às 22h00 (slot de 21h30 é o último válido para serviços de 30 min)

---

## [0.5.0] — Novembro 2024 — Pagamento misto

### Migration 005 — `005_pagamento_misto.sql`

#### Adicionado
- Suporte a **pagamento misto**: profissional e cliente podem combinar formas de pagamento (ex: "Pix + Cartão Débito")
- Componente `payment-selector.tsx` — UI para selecionar e combinar formas de pagamento

#### Alterado
- Campo `forma_pagamento` na tabela `agendamentos` mudou de ENUM para TEXT (armazena qualquer combinação)
- Formas disponíveis: Pix, Cartão Débito, Cartão Crédito, Crédito Bemol, Dinheiro

---

## [0.4.0] — Novembro 2024 — Disponibilidade, promoções e duração

### Migration 004 — `004_disponibilidade_e_promocoes.sql`

#### Adicionado
- Tabela **`indisponibilidades`** — permite bloquear dias inteiros ou intervalos de horário (pontuais ou recorrentes por dia da semana)
- Campo `duracao_minutos` nos serviços — profissional pode definir duração por serviço (padrão: 30 min)
- Campo `preco_promocional` e `promocao_ativa` nos serviços — preço especial ativável/desativável
- RPC `get_horarios_disponiveis(prof_id, data, duracao)` — calcula slots livres cruzando agendamentos + indisponibilidades
- Componente `indisponibilidade-modal.tsx` — UI para gerenciar bloqueios de agenda

#### Comportamento
- Quando um cliente agenda, o horário (e os 30 min seguintes) fica automaticamente indisponível
- Slots que ultrapassam 22h não são oferecidos

---

## [0.3.0] — Novembro 2024 — Portal do cliente e perfis

### Migration 003 — `003_fix_agendamento_publico.sql`

#### Corrigido
- Problemas na função `criar_agendamento_publico`
- Fuso horário: slots agora usam `America/Sao_Paulo` explicitamente

---

## [0.2.0] — Novembro 2024 — Perfis e portal público

### Migration 002 — `002_perfis_e_portal_cliente.sql`

#### Adicionado
- Tabela **`perfis`** — dados do profissional (nome do studio, WhatsApp, código único de 4 dígitos)
- **Código do profissional**: gerado automaticamente no cadastro (único, entre 1000–9999)
- Trigger `handle_new_user` — cria perfil automaticamente ao cadastrar usuário no Supabase Auth
- Campo `cliente_user_id` em agendamentos — vincula agendamento ao usuário cliente logado
- RPC `criar_agendamento_publico(...)` (SECURITY DEFINER) — criação segura de agendamentos públicos
- Rota `/buscar` — cliente busca profissional pelo código
- Rota `/p/[code]` — perfil público do profissional com catálogo e agendamento
- Rota `/cliente/agendamentos` — histórico de agendamentos do cliente

#### Segurança
- Políticas RLS para leitura pública de perfis de profissionais
- Políticas para clientes verem seus próprios agendamentos

---

## [0.1.0] — Outubro 2024 — Schema inicial

### Migration 001 — `001_initial_schema.sql`

#### Adicionado
- Tabela **`clientes`** — carteira de clientes do profissional
- Tabela **`servicos`** — catálogo de serviços com categoria (Cílios, Sobrancelhas, Depilação) e preço
- Tabela **`agendamentos`** — agenda com status, local, forma de pagamento e observações
- **Row Level Security (RLS)** em todas as tabelas — cada profissional só acessa seus dados
- Trigger `update_updated_at_column` — atualiza automaticamente o campo `atualizado_em`
- ENUMs: `categoria_servico`, `tipo_servico`, `status_agendamento`, `forma_pagamento`, `local_agendamento`
- Índices de performance em `user_id`, `data_hora`, `status`, `nome`, `categoria`

---

> 📖 Voltar para o [README.md](./README.md) | Ver [ARCHITECTURE.md](./ARCHITECTURE.md)
