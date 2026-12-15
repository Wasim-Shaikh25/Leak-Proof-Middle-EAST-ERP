# Staging deployment (Coolify)

Leak Proof ERP staging is deployed the same way as [CaseMap](https://github.com/Wasim-Shaikh25/CaseMap): Coolify builds the image on the server from this repository. GitHub Actions does not SSH in and does not push an image. The CaseMap SSH workflow (`.github/workflows/deploy.yml.disabled`) is not used here.

Only **staging** is defined. There is no production environment in this repo.

## Coolify resource

| Setting | Value |
|---|---|
| Resource type | **Docker Compose** (Coolify builds from the compose file; do not use the Nixpacks or static build pack) |
| Repository | `Wasim-Shaikh25/Leak-Proof-Middle-EAST-ERP` |
| Branch | `main` |
| Compose file | `/docker-compose.yml` (repository root) |
| Dockerfile | `/Dockerfile` (the `app` service builds it; context is the repository root) |
| Base directory | `/` |
| Service that receives the domain | `app` |
| Service that stays private | `db` (no domain, no public port) |
| Port the app listens on | **8080** (`PORT`) |
| Healthcheck path | **`/api/health`** (HTTP 200 and `{"ok":true}` only when PostgreSQL answers) |
| Healthcheck command | `curl -fsS http://127.0.0.1:8080/api/health` (curl is in the image) |
| Domain to assign | `erp-staging.example.com` — replace this with the staging hostname whose DNS points at the Coolify server. Assign it to service **`app`**, port **8080**. Enable HTTPS in Coolify. |

Coolify's proxy terminates TLS and forwards to the app container. Do not add Caddy, Nginx, or ports 80/443 to this compose file. CaseMap's compose still has Caddy from the old VPS setup; that would fight Coolify for 80/443, so this stack does not include it.

`docker-compose.yml` also publishes `8080:8080` so the app can be opened directly during a local or on-box check. If that host port is already taken on the Coolify server, remove the `ports` mapping on `app` and leave the container port as 8080. The domain mapping above is what browsers use.

## What Coolify starts

- **`db`** — `postgres:16-alpine`, healthcheck `pg_isready`, data in the named volume `pgdata`.
- **`app`** — built from `Dockerfile`. Uploaded photos and attachments are in the named volume `files` mounted at `/data/files`. The app waits until `db` is healthy, then creates tables from `database/schema.sql` and `database/views.sql`.

## Environment variables

Set these on the Coolify application (they are interpolated into `docker-compose.yml` and passed into the containers).

| Variable | Secret? | Required | Purpose |
|---|---|---|---|
| `POSTGRES_PASSWORD` | **Yes** | Yes | Database password. Change the default `change-me` before the first staging start. If it contains `@`, `:`, `/`, `#` or spaces, URL-encode it and set `DATABASE_URL` yourself. |
| `POSTGRES_USER` | No | No | Default `leakproof`. |
| `POSTGRES_DB` | No | No | Default `leakproof`. |
| `DATABASE_URL` | **Yes** (it contains the password) | No | Default is `postgres://$POSTGRES_USER:$POSTGRES_PASSWORD@db:5432/$POSTGRES_DB`. Set it only when the database is not the compose `db` service. |
| `COOKIE_SECURE` | No | Yes on staging | Set to `true`. The site is served over HTTPS by Coolify. `false` only for plain HTTP on localhost. |
| `PORT` | No | No | Leave unset. The process listens on **8080**. |
| `MAX_UPLOAD_MB` | No | No | Default `60`. Largest photo or attachment. |
| `FILES_DIR` | No | No | Default `/data/files` (the `files` volume). |
| `FRONTEND_DIR` | No | No | Default `/app/frontend/dist/server`. |
| `SCHEMA_DIR` | No | No | Default `/app/database`. |

Do not commit real values. `.env.example` lists the same keys for a local `docker compose` run.

After the first boot, open the domain and create the admin account in the browser. If that password is lost:

```bash
docker compose exec app npm run reset-admin -- <loginId> <newPassword> "Full name"
```

## GitHub Actions

`.github/workflows/deploy-staging.yml` runs on every push to `main` and on **Run workflow**. Pull requests run the build and tests only.

1. Build the front end (`node frontend/build.mjs`).
2. Install backend dependencies and run `npm test` against PostgreSQL.
3. On `main` only, trigger Coolify.

The deploy step is:

```bash
curl --fail --silent --show-error --request GET \
  --header "Authorization: Bearer $COOLIFY_API_TOKEN" \
  "$COOLIFY_WEBHOOK_URL"
```

If either secret is missing, the step logs that and exits successfully so a push is not blocked before Coolify is wired up.

### Repository secrets

In GitHub: **Settings → Secrets and variables → Actions**.

| Secret | Where to copy it from |
|---|---|
| `COOLIFY_WEBHOOK_URL` | Coolify → this application → **Webhooks**. Use the deploy webhook URL (a GET URL that queues a deployment). |
| `COOLIFY_API_TOKEN` | Coolify → **Keys & Tokens** → API token with permission to deploy this application. Sent as `Authorization: Bearer`. |

In Coolify, turn **off** "Auto Deploy" on git push if it is on. Otherwise a push to `main` deploys twice: once from Coolify's own GitHub webhook and once from this workflow. Pick one. This repo's workflow is the one that waits for tests to pass before calling the webhook.

## Local check of the same stack

```bash
cp .env.example .env          # set POSTGRES_PASSWORD
docker compose up -d --build
curl -fsS http://127.0.0.1:8080/api/health
```

Open `http://127.0.0.1:8080`, create the admin account, then sign in.

## Backups

Back up the `pgdata` volume (`pg_dump`) and the `files` volume every day. Both survive image rebuilds. `docker compose down` keeps them; `docker compose down -v` deletes them.
