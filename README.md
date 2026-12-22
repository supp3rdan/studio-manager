# 💅 Studio Manager

> Agenda online, clientes e financeiro para massoterapeutas, barbeiros, profissionais de beleza e outros autônomos. Next.js + TypeScript + Supabase.

[![Deploy](https://img.shields.io/badge/deploy-Vercel-black?logo=vercel)](https://studio-manager-three.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?logo=supabase)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://typescriptlang.org)

🔗 **Acesse agora:** [studio-manager-three.vercel.app](https://studio-manager-three.vercel.app)  
📦 **Repositório:** [github.com/supp3rdan/studio-manager](https://github.com/supp3rdan/studio-manager)

## Demonstração

| Painel | Agenda do dia | Ficha do cliente |
|---|---|---|
| ![Painel financeiro](docs/screenshots/painel.png) | ![Agenda do dia com horários livres e reservados](docs/screenshots/agenda.png) | ![Ficha do cliente com pontos de atenção](docs/screenshots/ficha.png) |

**Quatro visuais à escolha:** Clássico, Argila, Esmalte e Sérum.

![O mesmo painel nos quatro visuais](docs/screenshots/visuais.png)

**Relatório em PDF** com o nome e as cores do profissional:

![Relatório de agendamentos em PDF](docs/screenshots/relatorio.png)

<sub>Imagens com dados fictícios.</sub>

---

## 📋 O que é?

O **Studio Manager** reúne a operação de quem atende com hora marcada:

- 📅 **Agenda online:** o cliente marca pela página pública do profissional
- 💰 **Financeiro:** faturamento realizado, previsto e por forma de pagamento
- 👥 **Clientes:** cadastro, histórico e ficha com pontos de atenção
- 💼 **Serviços:** categorias livres, preços, durações e promoções
- 🕐 **Expediente:** dias, horários, intervalos e bloqueios

**Profissões atendidas:** massoterapeuta, barbeiro, cabeleireiro, manicure, designer de cílios e sobrancelhas, esteticista, podólogo, maquiador, tatuador, personal trainer ou qualquer outra, em texto livre. A escolha feita no cadastro define as categorias, os modelos de serviços e os textos.

---

## 🎯 Funcionalidades

### Para o profissional
| Funcionalidade | Descrição |
|---|---|
| **Painel** | Faturamento realizado e previsto, gráfico mensal e por forma de pagamento |
| **Agendamentos** | Criar, editar, remarcar, cancelar e concluir, com aviso de conflito e opção de encaixe |
| **Calendário** | Visão por semana ou por dia, faixa de horas ajustável e filtros de livres, reservados e indisponíveis |
| **Confirmação de presença** | Mensagem pronta de WhatsApp com link para o cliente confirmar ou remarcar |
| **Lista de espera** | Avisa quando abre vaga em um dia que estava lotado |
| **Clientes** | Cadastro com histórico de atendimentos |
| **Ficha do cliente** | Regiões, pressão, alergias, medicamentos e pontos de atenção, com aviso ao agendar. Completa para massoterapeuta, básica para esteticista e podólogo |
| **Serviços** | Categorias livres, modelos prontos por profissão, duração, preço e promoção |
| **Expediente e bloqueios** | Horário por dia da semana, intervalo entre atendimentos e bloqueio de dias ou horários |
| **Relatório em PDF** | Agendamentos do filtro atual, com o nome e as cores do profissional |
| **Aparência** | Quatro visuais em Menu → Aparência; a escolha acompanha a conta em qualquer aparelho |
| **Página pública** | Link `/p/CODIGO` e presença opcional na lista de profissionais |

### Para o cliente
| Funcionalidade | Descrição |
|---|---|
| **Buscar profissional** | Pelo código de 4 dígitos ou na lista em `/buscar`, por nome, profissão ou serviço |
| **Agendar** | Serviços, preços e horários livres em tempo real; exige login |
| **Pagamento misto** | Combinar formas (ex.: Pix + Dinheiro) |
| **Atendimento a domicílio** | Informar o endereço ao agendar |
| **Meus agendamentos** | Histórico, remarcação e cancelamento com até 2 horas de antecedência |
| **Lista de espera** | Entrar na fila quando o dia está lotado |

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia | Versão |
|---|---|---|
| **Framework** | Next.js (App Router) | 14.2.35 |
| **Linguagem** | TypeScript | 5.x |
| **Banco de dados** | Supabase (PostgreSQL) | - |
| **Autenticação** | Supabase Auth | - |
| **UI** | Tailwind CSS + Shadcn/ui + Radix UI | 3.x |
| **Formulários** | React Hook Form + Zod | 7.x / 3.x |
| **Gráficos** | Recharts | 2.x |
| **Calendário** | react-day-picker | 8.x |
| **Toasts** | Sonner | 1.x |
| **PDF** | jsPDF + jspdf-autotable | 4.x / 5.x |
| **Utilitários** | date-fns | 3.x |
| **E-mails** (opcional) | Resend | - |
| **Deploy** | Vercel | - |

---

## 🗂️ Estrutura de Rotas

```
/                             → Página inicial; quem está logado vai para a própria área
/buscar                       → Código ou lista de profissionais
/p/[code]                     → Página pública do profissional + agendamento
/a/[token]                    → Confirmação de presença pelo link

/login                        → Autenticação (aceita ?next=, só caminhos do próprio site)
/register                     → Cadastro (cliente ou profissional via ?tipo=)
/recuperar-senha              → Solicitar redefinição de senha
/redefinir-senha              → Formulário aberto pelo link do e-mail
/email-confirmado             → Página após a confirmação de e-mail

/dashboard                    → Painel financeiro (profissional)
/agendamentos                 → Lista, calendário e relatório (profissional)
/clientes                     → Lista de clientes (profissional)
/clientes/[id]                → Histórico e ficha do cliente (profissional)
/servicos                     → Serviços, categorias, expediente e bloqueios (profissional)
/cliente/agendamentos         → Agendamentos do cliente
/aparencia                    → Escolha do visual

/api/horarios-disponiveis           → GET  — Horários livres por data
/api/agendamentos/publico           → POST — Criar agendamento
/api/agendamentos/[id]/cancelar     → POST — Cancelar agendamento
/api/agendamentos/[id]/reagendar    → POST — Remarcar agendamento
/api/agenda/horario-liberado        → POST — Aciona a lista de espera
/api/cron/diario                    → Rotina diária (09h de Manaus, protegida por CRON_SECRET)
/api/auth/callback                  → Retorno de autenticação do Supabase
```

---

## ⚙️ Como rodar localmente

### Pré-requisitos
- Node.js 18+
- Conta no [Supabase](https://supabase.com)
- Git

### 1. Clone o repositório
```bash
git clone https://github.com/supp3rdan/studio-manager.git
cd studio-manager
```

### 2. Instale as dependências
```bash
npm install
```

### 3. Configure as variáveis de ambiente
Copie o `.env.example` e preencha:
```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Opcionais:

| Variável | Para que serve |
|---|---|
| `CRON_SECRET` | Autoriza a rotina diária e a lista de espera. O valor aparece ao rodar a migration 013 |
| `RESEND_API_KEY` | Envio de e-mails |
| `RESEND_FROM_EMAIL` | Remetente com domínio verificado na Resend. Sem ele, só o dono da conta da Resend recebe e-mails |
| `NEXT_PUBLIC_APP_URL` | Endereço do site usado nos links enviados |

### 4. Execute as migrations no Supabase
No painel do Supabase → **SQL Editor**, execute os arquivos de `supabase/migrations/` em ordem.

> **Banco novo:** antes da migration 006, execute a linha abaixo. Sem ela, as migrations 006 e 011 falham com *"cannot change return type of existing function"*.
>
> ```sql
> DROP FUNCTION IF EXISTS public.get_horarios_disponiveis(UUID, DATE, INTEGER);
> ```

| # | Arquivo | O que faz |
|---|---|---|
| 001 | `001_initial_schema.sql` | Tabelas principais + RLS básico |
| 002 | `002_perfis_e_portal_cliente.sql` | Tabela `perfis`, portal público, trigger de criação automática |
| 003 | `003_fix_agendamento_publico.sql` | Correções no agendamento público |
| 004 | `004_disponibilidade_e_promocoes.sql` | Tabela `indisponibilidades`, durações, promoções, horários disponíveis |
| 005 | `005_pagamento_misto.sql` | Suporte a pagamento misto (campo TEXT) |
| 006 | `006_horarios_07_as_22.sql` | Horários de atendimento: 07h–22h |
| 007 | `007_fix_servicos_rls_e_duracao.sql` | Correção RLS serviços + duração 60min para Cílios/Depilação |
| 008 | `008_fix_servicos_publico_rls.sql` | RPC `get_servicos_do_profissional` para clientes lerem serviços |
| 009 | `009_agendamentos_ocupados_e_login_obrigatorio.sql` | RPC `get_agendamentos_ocupados` + login obrigatório para agendar |
| 010 | `010_cancelamento_cliente_e_reagendamento.sql` | Cancelamento pela cliente (2h) e reagendamento pelo profissional |
| 011 | `011_fuso_horario_manaus.sql` | Fuso horário padrão America/Manaus |
| 012 | `012_seguranca_agendamentos.sql` | Segurança: conflito de horário no banco, RPCs com `auth.uid()`, RLS revisado, índices |
| 013 | `013_expediente_lembretes_lista_espera.sql` | Expediente configurável, lembretes com confirmação, remarcação pela cliente, lista de espera |
| 014 | `014_multiprofissoes_e_ficha_cliente.sql` | Profissões, categorias livres e ficha do cliente |
| 015 | `015_lista_de_profissionais.sql` | Lista de profissionais em `/buscar` |
| 016 | `016_contas_de_teste.sql` | Contas de teste fora da lista |
| 017 | `017_protege_contatos_dos_profissionais.sql` | E-mail e WhatsApp dos profissionais deixam de ser públicos |

### 5. Inicie o servidor
```bash
npm run dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

---

## 🔐 Regras de negócio

- **Expediente:** cada profissional define dias, horários e intervalos. Sem configuração, vale das 07h às 22h, de 30 em 30 minutos
- **Horários ocupados:** ficam ocultos para o cliente, e o banco recusa dois agendamentos no mesmo horário
- **Login obrigatório** para agendar
- **Remarcação e cancelamento** pelo cliente até 2 horas antes
- **Massoterapeuta:** novos cadastros começam com 15 minutos de intervalo entre sessões
- **Código do profissional:** 4 dígitos únicos, gerado no cadastro
- **Fuso horário:** America/Manaus (UTC-4)

### Privacidade
- Cada profissional só acessa os próprios clientes, agendamentos e fichas (Row Level Security)
- A ficha do cliente exige a autorização dele
- A lista de profissionais não mostra e-mail nem WhatsApp, e o profissional pode sair dela no perfil

---

## 🚀 Deploy

O projeto é implantado automaticamente na **Vercel** a partir da branch `main`:

1. Faça fork/clone do repositório
2. Conecte ao Vercel
3. Configure as variáveis de ambiente no painel da Vercel
4. Push na `main` → deploy automático

---

## 📚 Documentação Adicional

| Documento | Conteúdo |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Arquitetura completa, DFD, schema do banco, fluxo de dados |
| [CHANGELOG.md](./CHANGELOG.md) | Histórico de versões e migrations |
| [Documentacao-Studio-Manager.html](./Documentacao-Studio-Manager.html) | Documentação visual interativa |

---

## 🎨 Design

- **Visuais:** Clássico, Argila (padrão para contas novas), Esmalte e Sérum. As cores ficam em `app/temas.css`; os componentes usam os tokens, sem cores fixas
- **PWA:** Suporta instalação como app no celular (`manifest.json` + `sw.js`)
- **Responsivo:** Mobile-first com Tailwind CSS

---

> Desenvolvido com ❤️ para profissionais autônomos.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE).
