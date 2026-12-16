# Staging deployment (Coolify)

Leak Proof ERP staging follows [CaseMap](https://github.com/Wasim-Shaikh25/CaseMap): Coolify builds the image on the server from this repository. A push to `main` deploys through Coolify's GitHub App webhook. GitHub Actions runs the build and tests. It does not call Coolify unless that extra trigger is turned on (see below). Nothing is deployed over SSH.

Only **staging** exists. There is no production environment in this repo.

## What is live

| Setting | Value |
|---|---|
| URL | http://erp-staging.148.113.184.103.sslip.io |
| Server | `148.113.184.103` |
| Coolify application UUID | `wcvml1uxuvhxbmaqxvdrytys` |
| Build pack | **Dockerfile** (not Docker Compose, not Nixpacks) |
| Dockerfile | `/Dockerfile` at the repository root. Build context is the repository root. |
| Branch | `main` |
| Container port | **8080** |
| Healthcheck | **`/api/health`** (HTTP 200 and `ok: true` when PostgreSQL answers). The JSON also includes `version`, read from `backend/package.json`. The image runs `curl -fsS http://127.0.0.1:8080/api/health`. |
| Persistent storage | Volume mounted at **`/data/files`** (photos and attachments). |
| Database | A **separate Coolify-managed PostgreSQL 16** resource. The compose file's `db` service is not used on the server. |
| Auto deploy | **On.** Coolify's GitHub App webhook deploys on every push to `main`, the same way CaseMap does. |

`docker-compose.yml` is for a laptop (or any machine where you want app and Postgres together). Coolify staging does not read it. An earlier attempt to use the Docker Compose build pack failed because that file published host port **8080**, which another app on this server already uses. The committed compose file only `expose`s 8080 inside the Docker network.

## Environment variables on the Coolify app

Set these on application `wcvml1uxuvhxbmaqxvdrytys`.

| Variable | Secret? | Staging value | Purpose |
|---|---|---|---|
| `DATABASE_URL` | **Yes** | Provided by Coolify from the managed Postgres 16 resource (`postgres://…`). | The API connects with this string. It is not built from `POSTGRES_USER` / `POSTGRES_PASSWORD` in this repo. |
| `COOKIE_SECURE` | No | `false` | The sslip.io URL is plain HTTP. A `Secure` cookie would not be stored by the browser. |
| `MAX_UPLOAD_MB` | No | `60` | Largest photo or attachment. |
| `PORT` | No | Leave unset | The process listens on **8080**. |
| `FILES_DIR` | No | Leave unset | Image default `/data/files`, which is the persistent volume. |
| `FRONTEND_DIR` | No | Leave unset | Image default `/app/frontend/dist/server`. |
| `SCHEMA_DIR` | No | Leave unset | Image default `/app/database`. Tables are created on startup from `schema.sql` and `views.sql`. |

Do not commit real values.

After a fresh database, open the URL and create the admin account in the browser. If that password is lost, run this in the Coolify app terminal (the container working directory is `/app/backend`):

```bash
npm run reset-admin -- <loginId> <newPassword> "Full name"
```

## Switch the hostname to erp-staging.ecocodes.in

The sslip.io name is a stand-in. It encodes `148.113.184.103` and serves HTTP only.

1. At the DNS host for `ecocodes.in`, add an **A** record: `erp-staging` → `148.113.184.103`.
2. In Coolify, on application `wcvml1uxuvhxbmaqxvdrytys`, add the domain `https://erp-staging.ecocodes.in` and let Coolify issue the certificate. Remove `erp-staging.148.113.184.103.sslip.io` once the new name answers.
3. Set `COOKIE_SECURE` to `true` and redeploy. The session cookie is `SameSite=Strict` and must be marked Secure when the site is HTTPS. Leave it `false` while anyone still uses the HTTP sslip.io URL.
4. Open `https://erp-staging.ecocodes.in`, sign in, and confirm the session survives a refresh.

## GitHub Actions

`.github/workflows/deploy-staging.yml` runs on every push to `main`, on pull requests, and on **Run workflow**.

1. Build the front end (`node frontend/build.mjs`).
2. Install backend dependencies and run `npm test` against PostgreSQL.
3. The Coolify webhook step is **opt-in**. It runs only when the repository **variable** (not secret) `COOLIFY_TRIGGER_FROM_ACTIONS` is exactly `true`, and only on `main` (a pull request never deploys).

Coolify auto-deploy is the default, matching CaseMap. Leave `COOLIFY_TRIGGER_FROM_ACTIONS` unset. A push to `main` is deployed once, by Coolify's GitHub App webhook. Turning the Actions trigger on as well deploys a second time.

If you do set the variable to `true`, also add these repository **secrets**:

| Secret | Where to copy it from |
|---|---|
| `COOLIFY_WEBHOOK_URL` | Coolify → application `wcvml1uxuvhxbmaqxvdrytys` → **Webhooks**. Use the deploy webhook URL (a GET that queues a deployment). |
| `COOLIFY_API_TOKEN` | Coolify → **Keys & Tokens** → an API token that can deploy this application. Sent as `Authorization: Bearer`. |

If the variable is `true` but either secret is missing, the step logs that and exits successfully.

The call, when it runs, is:

```bash
curl --fail --silent --show-error --request GET \
  --header "Authorization: Bearer $COOLIFY_API_TOKEN" \
  "$COOLIFY_WEBHOOK_URL"
```

## Local stack

`docker-compose.yml` starts Postgres 16 and the app, with no host ports. To open the app on your machine:

```bash
cp .env.example .env
cp docker-compose.override.yml.example docker-compose.override.yml
docker compose up -d --build
curl -fsS http://127.0.0.1:8080/api/health
```

The override file publishes `8080:8080`. It is gitignored. Without it, the app is only reachable on the Compose network (`expose: "8080"`). From the host:

```bash
docker compose exec app curl -fsS http://127.0.0.1:8080/api/health
```

`COOKIE_SECURE` stays `false` for this HTTP localhost URL.

## Releasing

The app version is the `version` field in `backend/package.json`. The server reads that file and returns it on `GET /api/health`. The server build shows it in the footer as `vX.Y.Z`. The front end does not contain a hardcoded version. Keep `frontend/package.json` on the same version. `.github/workflows/release.yml` fails a tag that does not match both files.

1. Bump the version without creating a git tag. Use `patch`, `minor`, or `major`:

```bash
npm version patch --no-git-tag-version --prefix backend
npm version patch --no-git-tag-version --prefix frontend
```

Add an entry for that version to `CHANGELOG.md`.

2. Merge the bump to `main`. A merge to `main` auto-deploys staging when Coolify receives the GitHub App webhook.

3. On `main`, tag that commit `vX.Y.Z` (the `v` plus the `package.json` version) and push the tag:

```bash
git checkout main
git pull origin main
git tag vX.Y.Z
git push origin vX.Y.Z
```

For this first release the version is already `1.0.0`, so the tag is `v1.0.0`. Pushing a tag that matches `v*.*.*` runs `.github/workflows/release.yml`. The workflow checks the tag against `package.json`, then creates a GitHub Release with auto-generated notes. A tag that does not match the version fails the workflow.

4. In Coolify, deploy that tag or commit manually. The release workflow only publishes the GitHub Release.

A Coolify server that is reachable only on the LAN cannot receive GitHub webhooks, so deploys there are manual. Open the application in Coolify and deploy the tag or commit yourself.

## Backups

Back up the Coolify Postgres resource (`pg_dump`) and the `/data/files` volume every day. Both survive an image rebuild. Deleting the Coolify volume or the database resource deletes the data.
