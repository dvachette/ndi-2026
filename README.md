# ndi-2026

Production: https://ndi-2026.dvachette.fr (game: https://ndi-2026.dvachette.fr/maze, API: https://api.ndi-2026.dvachette.fr/api/health).

**Rendu Nuit de l'Info 2026** (guides pour le jury) : [docs/rendu/](docs/rendu/README.md).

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
2. On the server, as root (the script also works copied alone onto the server):
   `sudo ./install.sh --ci-key "$(cat ndi-2026-ci.pub)"`.
   It installs missing tools, creates the `deploy-ndi-2026` user (home, bash, no password,
   docker group), clones the repository into `~deploy-ndi-2026/ndi-2026` (or takes over an
   existing checkout), installs the deploy command and the restricted CI key, and writes
   `<repo>/.env` (git-ignored, random database password). If GitHub refuses the clone, it prints
   a deploy key to add (read-only) before running it again.
3. GitHub, environment `production`, secrets: `DEPLOY_HOST`, `DEPLOY_USER` (`deploy-ndi-2026`),
   `DEPLOY_SSH_KEY` (content of `ndi-2026-ci`), `DEPLOY_KNOWN_HOSTS` (`ssh-keyscan <host>`),
   optionally `DEPLOY_PORT`.
4. nginx: one TLS vhost per domain, proxying to the host ports above.
5. Firewall, for the TURN relay of the spectator mode (coturn, host network, not behind nginx):
   open `3478/udp`, `3478/tcp` and `49160-49200/udp`. The TURN host (default: the web domain)
   must resolve to the server directly. `install.sh` adds the settings to `.env`
   (`COMPOSE_PROFILES=turn`, random `TURN_SECRET`); the API hands out temporary credentials
   signed with that secret at `GET /api/ice-servers`, so the secret never reaches the browser.

Manual deployment or rollback:
`sudo -u deploy-ndi-2026 ndi-2026-deploy /home/deploy-ndi-2026/ndi-2026 v1.2.2`.
