# Agenda_WS — Backend

Backend completo do **Agenda_WS**, um SaaS de agenda e agendamento online para pequenos profissionais e
estabelecimentos que trabalham com horário marcado (barbeiros, cabeleireiras, manicures, podólogos,
tatuadores, esteticistas, massagistas, autônomos e pequenos estúdios).

Stack: **Node.js + TypeScript + Express + PostgreSQL + TypeORM**, com Zod, JWT, Docker e Docker Compose.

## Sumário

- [Arquitetura](#arquitetura)
- [Multi-tenancy](#multi-tenancy)
- [Planos e feature gates](#planos-e-feature-gates)
- [Como rodar (Docker)](#como-rodar-docker)
- [Como rodar localmente (sem Docker)](#como-rodar-localmente-sem-docker)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Migrations](#migrations)
- [Seed de desenvolvimento](#seed-de-desenvolvimento)
- [Testes](#testes)
- [Documentação da API (Swagger)](#documentação-da-api-swagger)
- [Lista de endpoints](#lista-de-endpoints)
- [Motor de disponibilidade e prevenção de double-booking](#motor-de-disponibilidade-e-prevenção-de-double-booking)
- [Assistente virtual](#assistente-virtual)
- [Próximos passos recomendados](#próximos-passos-recomendados)

## Arquitetura

```
src/
  config/         # validação de variáveis de ambiente (Zod)
  database/
    data-source.ts     # DataSource do TypeORM
    migrations/         # migrations hand-written (schema completo)
    seeds/               # seed de desenvolvimento
  entities/        # entidades TypeORM (schema do banco)
  middlewares/     # authenticate, attachEstablishment, requireFeature, validate, errorHandler, rateLimiter...
  modules/
    auth/                 # cadastro, login, refresh, recuperação de senha
    establishments/       # CRUD do estabelecimento + slug único
    plans/                # catálogo de planos + FeatureGateService (ponto único de checagem de plano)
    services/             # CRUD de serviços
    customers/            # CRUD de clientes + histórico
    business-hours/       # horário de funcionamento + exceções/bloqueios
    availability/         # AvailabilityService — motor de disponibilidade centralizado
    appointments/         # CRUD de agendamentos, confirmação, cancelamento, reagendamento, conclusão
    financial/             # registros financeiros e resumo
    dashboard/             # visão geral (hoje, próximos, financeiro, etc.)
    public-booking/        # endpoints públicos (página de agendamento)
    assistant/              # configuração + motor determinístico do assistente virtual
  docs/openapi.ts    # especificação OpenAPI usada pelo Swagger UI (/docs)
  routes/            # agregador de rotas (/api e /public)
  shared/            # AppError, resposta padrão, logger, paginação, segurança (hash/JWT)
  utils/             # helpers de data/timezone, slug, asyncHandler
  app.ts / server.ts
tests/
  unit/          # testes puros (sem banco): feature gates, slug, datas
  integration/   # testes end-to-end com supertest + Postgres real
```

Cada módulo separa claramente **routes → controllers (finas) → services (regra de negócio) → repositories
(acesso a dados) → schemas (Zod) → types**. Controllers nunca contêm regra de negócio.

## Multi-tenancy

Todo dado pertence a um `Establishment`, e todo `Establishment` pertence a um `User` (`ownerId`). As rotas
protegidas usam dois middlewares em conjunto:

1. `authenticate` — valida o JWT e popula `req.user`.
2. `attachEstablishment` — resolve o estabelecimento do usuário autenticado **no banco**, sempre filtrando
   por `ownerId = req.user.id`, e popula `req.establishmentId` / `req.establishment`.

**Nenhum service ou repository confia em um `establishmentId` vindo do corpo/query do frontend.** Um header
opcional `x-establishment-id` existe para já deixar o código pronto para múltiplos estabelecimentos por
usuário no futuro, mas ele só é aceito depois de verificado no banco que aquele estabelecimento pertence ao
usuário autenticado — nunca é usado "cegamente".

Testes automatizados (`tests/integration/tenant-isolation.test.ts`) garantem que um estabelecimento nunca
consegue ler, editar ou excluir dados de outro.

## Planos e feature gates

Toda a matriz de recursos por plano fica centralizada em `src/modules/plans/plans.constants.ts` e é checada
através de um único ponto: `FeatureGateService.canUseFeature(establishment, Feature.X)` (e o middleware
`requireFeature(Feature.X)`). Nenhuma outra parte do código verifica `establishment.plan` diretamente.

| Plano | Preço | Recursos |
|---|---|---|
| Teste/Free | R$0 | agenda, clientes, serviços, horários, agendamentos, histórico básico, página pública básica |
| Essencial | R$15/mês | tudo do Free |
| Profissional | R$25/mês | + personalização da página pública (logo, cores, capa, descrição, contato, endereço), histórico completo, financeiro básico |
| Assistente | R$30/mês | + assistente virtual de agendamento por fluxos (sem IA generativa) |

## Como rodar (Docker)

Pré-requisitos: Docker e Docker Compose instalados.

```bash
# 1. Suba os serviços (API + Postgres + Adminer)
docker compose up -d

# O próprio container da API já roda as migrations automaticamente antes de subir
# (veja o "command" do serviço "api" no docker-compose.yml).

# 2. (opcional) Popule o banco com dados de demonstração
docker compose exec api npm run seed
```

- API: http://localhost:3333
- Documentação (Swagger UI): http://localhost:3333/docs
- Adminer (cliente web para o Postgres): http://localhost:8080 (sistema: PostgreSQL, servidor: postgres, usuário/senha conforme `.env`)

## Como rodar localmente (sem Docker)

```bash
# 1. Suba apenas o Postgres via Docker (mais simples) ou use uma instância local
docker compose up -d postgres

# 2. Instale as dependências
npm install

# 3. Ajuste o .env se necessário — por padrão POSTGRES_HOST já está como "localhost"
#    (o .env já vem pronto para funcionar com o docker-compose acima)

# 4. Rode as migrations
npm run migration:run

# 5. (opcional) Popule com dados de demonstração
npm run seed

# 6. Inicie em modo desenvolvimento (hot reload)
npm run dev
```

## Variáveis de ambiente

O arquivo `.env` já vem preenchido com valores prontos para uso local com o `docker-compose.yml` (veja
`.env.example` para a referência completa). Principais variáveis:

| Variável | Descrição |
|---|---|
| `PORT` | Porta da API (padrão 3333) |
| `CORS_ORIGIN` | Origem(ns) permitida(s) para CORS (separadas por vírgula) |
| `POSTGRES_HOST` / `POSTGRES_PORT` / `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Conexão com o Postgres |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Segredos do JWT (**troque em produção**) |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | Expiração dos tokens (padrão 15m / 30d) |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | Janela e limite do rate limiting geral |
| `ASSISTANT_SESSION_TTL_MINUTES` | Tempo de expiração de uma sessão do assistente virtual |

> Nota: quando a API roda **dentro** do Docker Compose, `POSTGRES_HOST` é sobrescrito para `postgres`
> automaticamente pelo `docker-compose.yml`. Ao rodar a API fora do Docker (`npm run dev` na sua máquina),
> use `POSTGRES_HOST=localhost`, que já é o valor padrão do `.env`.

## Migrations

ORM: **TypeORM** (DataSource em `src/database/data-source.ts`). Uma única migration inicial
(`src/database/migrations/1700000000000-InitSchema.ts`) cria todo o schema: tabelas, enums, índices, foreign
keys e — mais importante — uma **constraint `EXCLUDE` do PostgreSQL** (via extensão `btree_gist`) que impede,
em nível de banco de dados, a existência de dois agendamentos ativos sobrepostos para o mesmo
estabelecimento (double-booking).

```bash
npm run migration:run       # aplica migrations pendentes
npm run migration:revert    # desfaz a última migration
npm run migration:generate -- src/database/migrations/NomeDaMigration   # gera uma nova migration a partir de mudanças nas entidades
npm run migration:create -- src/database/migrations/NomeDaMigration    # cria uma migration em branco
```

## Seed de desenvolvimento

```bash
npm run seed
# ou, via Docker:
docker compose exec api npm run seed
```

Cria (de forma idempotente — pode rodar mais de uma vez sem duplicar):

- Usuário demo: **demo@agendaja.com.br** / senha **Demo@123**
- Estabelecimento demo "Barbearia Demo" (plano Assistente) — página pública em `/public/establishments/barbearia-demo`
- Horário de funcionamento (seg–sex 09h–19h com intervalo 12h–13h, sáb 09h–13h, dom fechado)
- 3 serviços (Corte, Barba, Corte + Barba), 3 clientes
- Configuração do assistente virtual
- 4 agendamentos de exemplo (2 concluídos com financeiro pago, 1 confirmado para hoje, 1 futuro agendado)

## Testes

```bash
npm test
```

- `tests/unit/*`: testes puros, sem dependência de banco (feature gates, slugify, utilitários de data/timezone).
- `tests/integration/*`: testes end-to-end via `supertest`, cobrindo autenticação, **isolamento
  multi-tenant**, criação de agendamento, **prevenção de double-booking sob concorrência**, cálculo de
  disponibilidade, cancelamento, reagendamento, feature gates por plano, criação pública de agendamento e o
  fluxo completo do assistente virtual.

Os testes de integração precisam de um Postgres real. Rode-os apontando para o banco do `docker-compose`:

```bash
docker compose up -d postgres
POSTGRES_DB=agendaja npm run migration:run
npm test
```

> Recomenda-se usar um banco de dados dedicado para testes (ex: `POSTGRES_DB=agendaja_test`) para não afetar
> dados de desenvolvimento, já que os testes truncam as tabelas entre os casos.

## Documentação da API (Swagger)

Disponível em `/docs` (ex: http://localhost:3333/docs) assim que a API estiver no ar. A especificação fica em
`src/docs/openapi.ts` e cobre autenticação, parâmetros, respostas de sucesso/erro e quais rotas são públicas.

Padrão de resposta usado em toda a API:

```jsonc
// sucesso
{ "success": true, "data": { /* ... */ } }
// sucesso paginado
{ "success": true, "data": [ /* ... */ ], "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 } }
// erro
{ "success": false, "error": { "code": "SLOT_UNAVAILABLE", "message": "Este horário não está mais disponível." } }
```

## Lista de endpoints

### Autenticação (`/api/auth`)
`POST /register` · `POST /login` · `POST /refresh` · `POST /logout` · `POST /forgot-password` ·
`POST /reset-password` · `GET /me` (protegida) · `POST /change-password` (protegida)

### Estabelecimento (`/api/establishments`, protegidas)
`POST /` · `GET /me` · `PATCH /me` · `PATCH /me/plan`

### Planos (`/api/plans`)
`GET /` (público)

### Serviços (`/api/services`, protegidas)
`GET /` · `POST /` · `GET /:id` · `PATCH /:id` · `DELETE /:id`

### Clientes (`/api/customers`, protegidas)
`GET /` · `POST /` · `GET /:id` · `PATCH /:id` · `DELETE /:id` · `GET /:id/history`

### Horários de funcionamento (`/api/business-hours`, protegidas)
`GET /` · `PUT /` · `GET /exceptions` · `POST /exceptions` · `DELETE /exceptions/:id`

### Disponibilidade (`/api/availability`, protegida)
`GET /?serviceId=&date=`

### Agendamentos (`/api/appointments`, protegidas)
`GET /` · `POST /` · `GET /:id` · `PATCH /:id/reschedule` · `PATCH /:id/notes` · `POST /:id/confirm` ·
`POST /:id/cancel` · `POST /:id/complete` · `POST /:id/no-show`

### Financeiro (`/api/financial`, protegidas — requer plano Profissional+)
`GET /summary` · `GET /records` · `POST /records` · `PATCH /records/:id`

### Dashboard (`/api/dashboard`, protegida)
`GET /overview`

### Assistente virtual — configuração (`/api/assistant`, protegida — requer plano Assistente)
`GET /config` · `PATCH /config`

### Página pública de agendamento (`/public/establishments`, sem autenticação)
`GET /:slug` · `GET /:slug/services` · `GET /:slug/business-hours` · `GET /:slug/availability?serviceId=&date=` ·
`POST /:slug/appointments`

### Assistente virtual — widget público (`/public/assistant`, sem autenticação)
`POST /:slug/start` · `POST /:slug/message`

## Motor de disponibilidade e prevenção de double-booking

`AvailabilityService.getAvailableSlots({ establishmentId, serviceId, date })` é o **único** lugar onde a
disponibilidade é calculada — usado pelo dashboard, pela página pública e pelo assistente virtual. Ele
considera: horário de funcionamento do dia da semana, exceções (dia fechado / período bloqueado / horário
customizado), duração do serviço, agendamentos já existentes e o horário atual (não oferece horários no
passado).

Mesmo assim, o backend **sempre revalida** a disponibilidade no momento da criação/reagendamento do
agendamento (nunca confia apenas na consulta prévia do frontend) — e, como camada final de segurança contra
condição de corrida, o banco de dados possui uma constraint `EXCLUDE` que torna fisicamente impossível
persistir dois agendamentos ativos sobrepostos para o mesmo estabelecimento, mesmo sob requisições
simultâneas.

## Assistente virtual

Disponível apenas no plano Assistente (`Feature.ASSISTANT`). É um mecanismo **determinístico de máquina de
estados** (`AssistantFlowService`, em `src/modules/assistant/assistant-flow.service.ts`) — **sem nenhuma
IA generativa**. O estado da conversa fica em `AssistantSession` (com expiração configurável). Fluxos
suportados: menu principal, consulta de serviços/preços/horário/endereço/contato, agendamento completo
(serviço → data → horário → nome → telefone → confirmação) e cancelamento/reagendamento de agendamentos
existentes. As mensagens (boas-vindas, confirmação, cancelamento, fechado, fallback etc.) são configuráveis
por estabelecimento em `AssistantConfig`.

O widget web consome `POST /public/assistant/:slug/start` e `POST /public/assistant/:slug/message`. O
`sessionId` retornado deve ser reaproveitado pelo frontend a cada nova mensagem.

## Próximos passos recomendados

- Adicionar envio real de e-mail (recuperação de senha hoje retorna o token diretamente em ambiente de
  desenvolvimento, já que nenhum serviço externo pago foi integrado).
- Upload de imagens (logo/capa) para um storage (ex: S3) — hoje `logoUrl`/`coverImageUrl` são apenas campos
  de texto (URL).
- Suporte a múltiplos estabelecimentos por usuário (a arquitetura já foi desenhada para isso — a checagem de
  "um estabelecimento por usuário" está isolada em `EstablishmentsService.createForOwner` e pode ser
  removida sem impacto no restante do sistema).
- Integração futura do assistente com WhatsApp/Telegram/Instagram (fora do escopo deste MVP).
- Pipeline de CI rodando `npm run lint`, `npm test` e `npm run build` a cada push.
- Dockerfile de produção multi-stage (`npm run build` + `npm start`, imagem final sem devDependencies).
