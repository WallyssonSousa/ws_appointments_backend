# Agenda WS: API

Multi-tenant API for online booking, built for small businesses that work by appointment (barbers, hairdressers, tattoo artists, small studios).

Front end: [ws_appointments_frontend](https://github.com/WallyssonSousa/ws_appointments_frontend)

## Features

- Services, customers, business hours, exceptions and appointments
- Public booking page: customers book without an account
- Availability engine shared by the dashboard, the public page and the assistant
- Rule-based booking assistant (a state machine, no generative AI)
- Plans with feature gates, financial records and a dashboard
- JWT access and refresh tokens, rate limiting and Swagger docs

## Tech stack

Node.js · TypeScript · Express · PostgreSQL · TypeORM · Zod · Docker · Jest

## Getting started

Requires Docker.

```bash
cp .env.example .env
docker compose up -d                  # API + PostgreSQL + Adminer, runs migrations
docker compose exec api npm run seed  # optional demo data
```

- API: http://localhost:3333
- Swagger UI: http://localhost:3333/docs

To run the API outside Docker, set `POSTGRES_HOST=localhost` in `.env`, then:

```bash
docker compose up -d postgres
npm install
npm run migration:run
npm run dev
```

### Tests

```bash
npm test
```

Integration tests need a running PostgreSQL and truncate tables between cases, so point them at a dedicated database.

## Technical decisions

- **Double booking is blocked by the database.** The service revalidates each slot, and a PostgreSQL `EXCLUDE` constraint rejects overlapping active appointments even under concurrent requests.
- **The client never decides the tenant.** The establishment is resolved from the authenticated user, and integration tests check that one tenant cannot access another's data.
- **One place for plan rules.** Every plan check goes through `FeatureGateService`, so no other code reads the plan directly.
- **Thin controllers.** Each module separates routes, controllers, services, repositories and schemas.

## Status

MVP complete, not deployed. Next: real email delivery for password recovery, image upload and a CI pipeline.
