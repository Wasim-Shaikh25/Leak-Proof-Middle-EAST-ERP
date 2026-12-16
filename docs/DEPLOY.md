# Deployment (Coolify, by tag)

Two environments run on one Coolify server. **Nothing deploys automatically.** You pick a release tag and deploy it by hand.

| Environment | URL | Coolify application UUID |
|---|---|---|
| staging | https://staging-abudhabi-erp.lpe.app | `4oklc4z2vxfpuaqh1w7dyg49` |
| production | https://abudhabi-erp.lpe.app | `g4j0lhnjnxsbjsmjgbopxt9u` |

Coolify project: **Leak-Proof-Middle-EAST-ERP**, with environments `staging` and `production`. Each environment has its own PostgreSQL 16 resource (`erp-db-staging`, `erp-db-production`) and its own application.

## Release flow

1. Open a PR and merge it into `main`. CI runs the build and tests.
2. The **Tag on merge** workflow creates the next tag, `vX.Y.Z` (patch by default). Labels on the PR change it: `release:minor`, `release:major`, `release:skip` (no tag). The first tag was `v1.0.0`.
3. Deploy the tag, to staging first, then production:
   - **GitHub:** Actions → **Deploy** → Run workflow → choose environment and tag.
   - **Coolify:** open the application → Configuration → set *Git Branch* to the tag (for example `v1.0.3`) **and** *Commit SHA* to that tag's commit (`git rev-parse v1.0.3`) → Save → **Deploy**. Without the SHA Coolify names every image `:HEAD` and may reuse an old one, so tick *Force rebuild* then.

Coolify builds `/Dockerfile` from that tag on the server and tags the image with the commit. It keeps **no** old images (`docker_images_to_keep = 0`), and a daily Docker cleanup (03:00) removes unused images. To roll back, deploy an older tag again (it rebuilds).

The Deploy workflow needs two repository secrets: `COOLIFY_URL` (base URL of Coolify) and `COOLIFY_API_TOKEN` (Coolify → Keys & Tokens, `root` or `deploy` ability).

## App version

The running version is the `version` field in `backend/package.json`. The server reads that file and returns it on `GET /api/health`. The server build shows it in the footer as `vX.Y.Z`. The front end reads the version from that response. Keep `frontend/package.json` on the same version.

Before merging a release, set both files to the version **Tag on merge** will create. The default next tag is a patch bump of the latest `vX.Y.Z` tag. `release:minor` and `release:major` change that number. Use `patch`, `minor`, or `major` to match:

```bash
npm version patch --no-git-tag-version --prefix backend
npm version patch --no-git-tag-version --prefix frontend
```

Add an entry for that version to `CHANGELOG.md`. **Tag on merge** refuses to create the tag when either `package.json` differs from it. Pushing the tag runs `.github/workflows/release.yml`, which checks the tag against both files and creates a GitHub Release with auto-generated notes. A mismatch fails that workflow.

Do not push the tag by hand. **Tag on merge** creates it when the PR lands on `main`. Merging does not deploy. Deploy the new tag afterwards, as in Release flow.

A Coolify server that is reachable only on the LAN cannot receive GitHub webhooks, so deploys there are manual. Open the application in Coolify and deploy the tag or commit yourself.

## Environment variables (set in Coolify, never in git)

Set on each application. The three `*.example` files in the repo document the keys:
`.env.local.example` (laptop), `.env.staging.example`, `.env.production.example`.

| Variable | Secret? | Value |
|---|---|---|
| `DATABASE_URL` | **Yes** | Internal URL of that environment's Coolify Postgres resource |
| `COOKIE_SECURE` | No | `true` (the site is HTTPS at Cloudflare) |
| `MAX_UPLOAD_MB` | No | `60` |
| `PORT`, `FILES_DIR`, `FRONTEND_DIR`, `SCHEMA_DIR` | No | Leave unset. Image defaults are correct. |

Each application has a persistent volume mounted at `/data/files` (photos and attachments).

After a fresh database, open the site and create the admin account. If that password is lost, run this in the Coolify application terminal (working directory `/app/backend`):

```bash
npm run reset-admin -- <loginId> <newPassword> "Full name"
```

## HTTPS and domains

HTTPS ends at **Cloudflare**. The Cloudflare tunnel sends plain HTTP to Coolify's proxy (Traefik) on the server, so the domains in Coolify are `http://…` and Coolify requests no certificates.

Tunnel public hostnames (service `http://localhost:80` for all three; use `http://`, not `https://`). Hostnames have one level in front of `lpe.app` because Cloudflare's free certificate does not cover two levels:

| Hostname | Service |
|---|---|
| `staging-abudhabi-erp.lpe.app` | `http://localhost:80` |
| `abudhabi-erp.lpe.app` | `http://localhost:80` |
| `coolify-abudhabi.lpe.app` (Coolify dashboard) | `http://localhost:80` |

Traefik picks the app from the `Host` header.

## Local stack

```bash
cp .env.local.example .env.local
cp docker-compose.override.yml.example docker-compose.override.yml
docker compose --env-file .env.local up -d --build
curl -fsS http://127.0.0.1:8080/api/health
```

`docker-compose.yml` is for a laptop only. Coolify builds the `Dockerfile` directly.

## Backups

Both databases, the uploaded-file volumes and Coolify's own data are backed up automatically to the Windows PC that hosts the VM. See [BACKUP.md](BACKUP.md) for the schedule, the restore steps and the passwords you must keep outside the server. Deleting a Coolify volume or database resource still deletes the live data.

The two databases run a custom image (`erp-postgres-pgbackrest:16`) with a config mount at `/etc/pgbackrest`. Do not change either in Coolify.
