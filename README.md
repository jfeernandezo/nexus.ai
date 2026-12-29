# Nexus.ai

A dashboard for people who run paid media for several clients and want Google Ads, Meta Ads and TikTok Ads in one place, with AI to help read the numbers.

> **Status: early development, not ready for production.** The interface is in Portuguese.

## What is in the code today

- Sign-up, login, email verification and password reset
- Agencies, clients and users as separate entities
- OAuth connection flows for Google Ads, Meta Ads and TikTok Ads, with a service to encrypt the tokens
- Screens for the dashboard, campaigns, integrations and reports
- AI insights through the Anthropic API. Without a key, the app returns sample text
- Background workers with scheduled jobs (BullMQ)

## What is still missing

- Daily sync of campaign metrics from the three ad platforms
- Token refresh inside the workers
- PDF export for reports

## Structure

| Folder | What it does |
|---|---|
| `apps/web` | Interface, in Next.js 14 |
| `apps/api` | API, in NestJS |
| `apps/workers` | Scheduled jobs, in BullMQ |
| `packages/db` | Prisma schema, migrations and seed (Postgres with pgvector) |
| `packages/shared` | Shared types, schemas and constants |

## Running locally

You need Node 20+, pnpm 9+ and Docker.

```bash
pnpm install
cp .env.example .env
cp apps/api/.env.local.example apps/api/.env.local
cp apps/web/.env.local.example apps/web/.env.local
cp apps/workers/.env.local.example apps/workers/.env.local
```

Fill in the values. The example files explain each one. Then:

```bash
pnpm docker:up
pnpm db:generate
pnpm db:migrate
pnpm dev
```

The web app runs at `http://localhost:3000`.
