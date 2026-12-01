# AUTOSAVE

Gestão de veículos e frota: cadastro de veículos, clientes e documentos (CNH/CRLV), consulta de placa, endereços geocodificados, API pública para parceiros e portal externo para clientes.

Deploy: Vercel · Banco/Auth: Supabase (Postgres + Auth).

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| UI | React 19 + Tailwind CSS 3 |
| Auth | Supabase Auth + `@supabase/ssr` |
| Banco | Postgres (Supabase), acesso via `@supabase/supabase-js` |
| Migrations | SQL em `prisma/migrations/` (Prisma CLI, somente histórico) |
| Deploy | Vercel (cron diário do alerta de saldo) |

## Rodando localmente

Pré-requisitos: Node 20+, acesso ao projeto Supabase.

```bash
npm install
cp .env.example .env.local   # preencha as variáveis
npm run dev                  # http://localhost:3000
```

O app precisa de um usuário com membership `active` em `workspace_members` para acessar as telas internas. O papel (`owner`, `admin`, `fleet_manager`, `client`, ...) decide o que aparece: `client` só vê `/portal`.

### Variáveis de ambiente

Todas estão documentadas em [`.env.example`](.env.example). As obrigatórias: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY` e `DEFAULT_WORKSPACE_ID`.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Sobe o build |
| `npm run lint` | ESLint (Next + regras de React 19) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Testes unitários (`node --test`) |
| `npm run db:status` | Diagnóstico das migrations no banco |

## Rotas

**Público:** `/` (landing), `/login`, `/cadastro`

**App interno:** `/painel`, `/cadastros` (clientes), `/veiculos`, `/enderecos`, `/documentos/usuarios/cnh`, `/documentos/veiculos/crlv`, `/api-docs`, `/relatorios`, `/saldo`, `/membros`

**Portal do cliente (role `client`):** `/portal`, `/portal/perfil`, `/portal/pedir-api`

**API v1** (header `x-api-key`, chave com hash e campos liberados por recurso):

| Rota | Uso |
|---|---|
| `GET/POST /api/v1/vehicles` | Busca por placa (inclusive parcial) e upsert por placa |
| `GET /api/v1/customers` | Consulta de clientes |
| `GET /api/v1/places/search` | Busca de endereços (cache de 90 dias) |
| `POST /api/v1/places/invalidate` | Invalida cache de endereços |
| `GET /api/v1/ping` | Healthcheck autenticado |

Documentação viva para parceiros: tela `/api-docs` (gera/revoga chaves, mostra campos e webhooks).

## Arquitetura

- `src/proxy.ts` é o middleware do Next 16: valida a sessão Supabase, exige membership `active` e isola o portal do cliente. É o ponto único de bloqueio; as páginas também checam o papel.
- As telas são Server Components que leem o banco com `createAdminClient()` (service role). Ou seja, **RLS não é a linha de defesa** — a autorização vem do proxy + checagens por página. Toda rota nova precisa repetir essa checagem.
- Mutações usam Server Actions (`actions.ts` ao lado de cada página).
- `src/lib/` concentra integrações e regras: APIBrasil/FIPE (placa), Google Places/Nominatim (`places`), enriquecimento veicular, WhatsApp, chaves de API e webhooks.
- Consultas pagas passam por cache (`plate_lookup_cache`, `places_cache`) e têm teto/cota para não estourar custo.

### Banco de dados

O Supabase é a fonte de verdade. O histórico de schema está em `prisma/migrations/*.sql`, mas **este banco não tem a tabela `_prisma_migrations`**: as migrations foram aplicadas manualmente pelo SQL Editor. Por isso `npx prisma migrate deploy` vai tentar rodar tudo de novo e falhar (as tabelas já existem).

> Antes de usar o Prisma CLI neste banco, faça o *baseline*: `npx prisma migrate resolve --applied <migration>` para cada migration já aplicada. Isso cria só o registro em `_prisma_migrations`, sem tocar nas tabelas. A partir daí `migrate deploy` funciona para as próximas.

`prisma/schema.prisma` modela apenas `Vehicle` e o client gerado (`src/generated/prisma`) **não é importado em runtime** — o app usa a API REST do Supabase. Não rode `prisma migrate dev`/`db push` esperando refletir o banco real: ele recriaria um schema incompleto. Mudanças de schema são migrations SQL aditivas.

## Deploy

Push na `main` → build na Vercel. Configure as variáveis de ambiente no projeto da Vercel (Production/Preview) e o cron em `vercel.json` (`/api/cron/balance-alert`, diário às 11h UTC). O `CRON_SECRET` precisa existir nos dois lados.

## Qualidade

- `npm run lint`, `npm run typecheck`, `npm test` e `npm run build` devem passar antes de abrir PR.
- Testes atuais: parsing/dedupe de endereços (`tests/places-address.test.mjs`). Fluxos de API e auth ainda não têm cobertura — contribuições bem-vindas.
