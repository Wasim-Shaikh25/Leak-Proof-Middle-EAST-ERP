# Back end

Node.js + Express + PostgreSQL. Serves the built front end, the REST API under `/api`, live updates (`/api/events`, Server-Sent Events) and uploaded files (`/_blob/<id>`).

```bash
cp .env.example .env     # DATABASE_URL, PORT, FILES_DIR, FRONTEND_DIR, MAX_UPLOAD_MB, COOKIE_SECURE
npm install
npm start                # creates / updates tables on start (database/schema.sql + views.sql)
npm run reset-admin -- admin NewPass123 "Owner"
npm run export -- backup.json
```

API reference: docs/SPECIFICATION.md §9.
