# ndi-2026

Vue 3 + Express 5 + PostgreSQL monorepo (npm workspaces), served by Apache in Docker.

```
apps/web/         Vue 3 + Vite + TypeScript + Vue Router + Pinia
apps/api/         Express 5 + TypeScript, node-postgres + SQL migrations
packages/shared/  types and zod schemas shared by web and api
docker/           Dockerfiles, Apache config
compose.yaml      db (PostgreSQL 18) + api + web (Apache)
deploy/           server install script and tag deployment script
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

- App: http://localhost:3100 (API through Apache: `/api/health`, `/api/scores`)
- API: http://localhost:3101

`compose.yaml` is the production stack: the database is only on an internal Docker network.
`compose.override.yaml` (loaded automatically, ignored by the deployment) publishes PostgreSQL
on 127.0.0.1:5432 for `npm run dev`.

The API applies pending migrations at startup.
New migration: add `apps/api/migrations/NNN_description.sql` (applied once, in name order).

## Deployment

Pushing a release tag deploys it: `git tag v1.2.3 && git push origin v1.2.3`.
The `Deploy` workflow runs the CI, then connects over SSH to the server as a dedicated user whose
key can only run `ndi-2026-deploy`; the SSH command line is the tag. The server fetches the tag,
checks it out and runs `docker compose -f compose.yaml up -d --build --wait`.

| Domain | Host port | Service |
|---|---|---|
| `ndi-2026.dvachette.fr` | 127.0.0.1:3100 | web (Apache, Vue build) |
| `api.ndi-2026.dvachette.fr` | 127.0.0.1:3101 | api (Express), paths under `/api` |

### Server setup (once)

1. Generate the CI key pair (anywhere): `ssh-keygen -t ed25519 -N '' -f ndi-2026-ci`
2. On the server, from a checkout of this repository:
   `sudo deploy/install.sh --ci-key "$(cat ndi-2026-ci.pub)"`.
   It creates the `ndi2026` user (docker group), `/srv/ndi-2026/.env` (random database password)
   and prints a GitHub deploy key to add (read-only) before running it again to clone the repo.
3. GitHub, environment `production`, secrets: `DEPLOY_HOST`, `DEPLOY_USER` (`ndi2026`),
   `DEPLOY_SSH_KEY` (content of `ndi-2026-ci`), `DEPLOY_KNOWN_HOSTS` (`ssh-keyscan <host>`),
   optionally `DEPLOY_PORT`.
4. nginx: one TLS vhost per domain, proxying to the host ports above.

Manual deployment or rollback: `sudo -u ndi2026 ndi-2026-deploy /srv/ndi-2026 v1.2.2`.
