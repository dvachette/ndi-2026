# ndi-2026

Vue 3 + Express 5 + PostgreSQL monorepo (npm workspaces), served by Apache in Docker.

```
apps/web/         Vue 3 + Vite + TypeScript + Vue Router + Pinia
apps/api/         Express 5 + TypeScript, node-postgres + SQL migrations
packages/shared/  types and zod schemas shared by web and api
docker/           Dockerfiles, Apache config
compose.yaml      db (PostgreSQL 18) + api + web (Apache)
```

Configuration: `.env` (generated, not committed; template: `.env.example`).

## Development

```sh
npm install
npm run db:up       # PostgreSQL in Docker, published on 127.0.0.1:5432
npm run dev         # shared (watch) + API (tsx watch, :3000) + Vite (:5173, proxies /api)
```

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

## Full stack in Docker

```sh
npm run up          # docker compose up -d --build --wait
npm run down
```

- App: http://localhost:8080
- API through Apache: `/api/health`, `/api/items`

The API applies pending migrations at startup.
New migration: add `apps/api/migrations/NNN_description.sql` (applied once, in name order).
