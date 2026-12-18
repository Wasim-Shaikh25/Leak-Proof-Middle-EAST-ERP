# Leak Proof App — one image for the API and the built front end.
# Coolify builds this file directly (Dockerfile build pack, context: repository root).
# curl is installed because Coolify's healthcheck runs curl inside the container.
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY frontend/package.json frontend/build.mjs frontend/
COPY frontend/src frontend/src
RUN cd frontend && node build.mjs

COPY database database
COPY backend/package.json backend/package-lock.json backend/
RUN cd backend && npm ci --omit=dev

COPY backend/src backend/src
COPY backend/scripts backend/scripts

ENV NODE_ENV=production \
    PORT=8080 \
    FRONTEND_DIR=/app/frontend/dist/server \
    SCHEMA_DIR=/app/database \
    FILES_DIR=/data/files \
    COOKIE_SECURE=false \
    MAX_UPLOAD_MB=60

# Pre-create the upload directory as the runtime user so Docker's first
# initialization of the named volume is writable (see docker-compose.yml).
RUN useradd -m -u 10001 leakproof \
    && mkdir -p /data/files \
    && chown -R leakproof:leakproof /app /data

USER leakproof
WORKDIR /app/backend
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
    CMD curl -fsS "http://127.0.0.1:${PORT}/api/health" || exit 1

CMD ["node", "src/server.js"]
