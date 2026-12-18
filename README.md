# Leak Proof App – source code

The business app of Leak-Proof Pumps & Seals ME, split into three parts:

| Folder | What it is | Tech |
|---|---|---|
| `frontend/` | The app people use: Sales, Production, Purchase, Store, Dispatch, Analysis | Plain JavaScript single-page app, built into one HTML file |
| `backend/` | Server: sign-in, data API, live updates, photo/file storage | Node.js 20+, Express |
| `database/` | Tables, indexes and reporting views | PostgreSQL 14+ |
| [`docs/SPECS.md`](docs/SPECS.md) | **Product specification** converted from the owner's PDF: modules, workflows, rules, data model, API | |
| `docs/SPECIFICATION.md` | The same specification as shipped with the source tree | |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Staging on Coolify (Dockerfile build pack, managed Postgres, domain, healthcheck) | |

## Run it

**With Docker** (local app + Postgres; staging uses Coolify, see [`docs/DEPLOY.md`](docs/DEPLOY.md)):
```bash
cp .env.local.example .env.local
cp docker-compose.override.yml.example docker-compose.override.yml
docker compose --env-file .env.local up -d --build
# open http://localhost:8080 and create the admin account
```

**By hand** (Node.js 20+ and PostgreSQL 14+):
```bash
cd frontend && node build.mjs                  # builds dist/
cd ../backend && cp .env.example .env          # set DATABASE_URL
npm install && npm test && npm start           # http://localhost:8080
```

## Builds of the front end
- `frontend/dist/server/index.html` – served by the back end (data in PostgreSQL, shared by the whole team).
- `frontend/dist/leak-proof-app.html` – one self-contained file (browser-only storage or a live data folder; also runs inside Claude).

Read [`docs/SPECS.md`](docs/SPECS.md) before changing anything. Section 11 explains how to add a feature. Staging deploy settings are in [`docs/DEPLOY.md`](docs/DEPLOY.md).
