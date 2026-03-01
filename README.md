# Windows Explorer-like Monorepo

Implementasi web app ala Windows Explorer:
- panel kiri: folder tree (recursive, expandable/collapsible, lazy-load)
- panel kanan: direct children dari folder terpilih (folder + file), list view `Name / Type / Size`
- API versioned REST `v1`

## Tech Stack
- Backend: `Bun + Elysia + TypeScript + Drizzle ORM + postgres-js`
- Frontend: `Vue 3 Composition API + Vite + TypeScript`
- Database: `PostgreSQL`
- Arsitektur: clean-layered (`interface -> application -> infrastructure -> domain`)
- Monorepo: `apps/*`, `packages/*`

## Version Notes
Versi yang dipakai saat implementasi ini:
- Docker image Bun: `oven/bun:1.2`
- Docker image PostgreSQL: `postgres:16-alpine`
- Backend:
  - `elysia@^1.1.20`
  - `drizzle-orm@^0.44.6`
  - `postgres@^3.4.5`
  - `typescript@^5.6.3`
- Frontend:
  - `vue@^3.5.13`
  - `vite@^5.4.10`
  - `vitest@^2.1.8`
  - `@playwright/test@^1.54.2`

## Struktur Repo
```text
apps/
  backend/
  frontend/
packages/
  shared/
db/
  migrations/
  seeds/
docs/
  ERD.md
  openapi-v1.yaml
docker-compose.yml
```

## Quick Start (Docker)
Jalankan semua service:
```bash
docker compose up -d --build
```

URL:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- API Base: `http://localhost:3000/api/v1`

Reset database dari nol:
```bash
docker compose down -v
docker compose up -d --build
```

## Menjalankan Per Folder (Tanpa Docker)
### 1) Backend (`apps/backend`)
```bash
cd apps/backend
cp .env.example .env
# sesuaikan DATABASE_URL
bun install
bun run dev
```

### 2) Frontend (`apps/frontend`)
```bash
cd apps/frontend
cp .env.example .env
# sesuaikan VITE_API_BASE_URL jika perlu
bun install
bun run dev --host 0.0.0.0 --port 5173
```

### 3) Shared package (`packages/shared`)
`packages/shared` berisi tipe API bersama untuk sinkronisasi FE/BE, tidak perlu dijalankan sebagai service.

## Menjalankan Dari Root Monorepo
```bash
bun install
bun run dev:backend
bun run dev:frontend
```

## API Ringkas
Base: `http://localhost:3000/api/v1`

- `GET /folders/root?limit=100&offset=0`
- `GET /folders/:id`
- `GET /folders/:id/children?limit=20&offset=0&includeFiles=true`
- `GET /folders/search?q=...&scope=global|subtree&folderId=...&limit=20&offset=0`

Response envelope konsisten:
```json
{
  "success": true,
  "meta": {
    "requestId": "uuid",
    "timestamp": "2026-03-01T00:00:00.000Z"
  },
  "data": {}
}
```

## Testing
### Backend
```bash
bun --cwd apps/backend run check
bun --cwd apps/backend run test
```

### Frontend (type-check)
```bash
bun --cwd apps/frontend run check
```

### Frontend unit + E2E (stabil via container)
Karena environment Bun tertentu bisa konflik dengan worker Vitest/Playwright, jalankan via Node/Playwright container.

Unit:
```bash
docker run --rm -v "C:/Project/test infokes:/src:ro" node:22-alpine sh -lc "cp -R /src/apps/frontend /tmp/frontend && cd /tmp/frontend && npm install --no-audit --no-fund && npx vitest run"
```

E2E:
```bash
docker run --rm --add-host=host.docker.internal:host-gateway -v "C:/Project/test infokes:/src:ro" mcr.microsoft.com/playwright:v1.58.2-noble sh -lc "cp -R /src/apps/frontend /tmp/frontend && cd /tmp/frontend && npm install --no-audit --no-fund && PW_WEBSERVER_CMD='npm run dev -- --host 0.0.0.0 --port 5173' VITE_API_BASE_URL=http://host.docker.internal:3000/api/v1 npx playwright test"
```

## Catatan Implementasi
- Data model: adjacency list (`folders.parent_id`)
- Index penting:
  - `folders(parent_id)`
  - `folders(parent_id, lower(name))`
  - `files(folder_id)`
  - unique sibling folder name
- Tree kiri recursive dari nol (tanpa library tree)
- Right panel menggunakan merged entries + unified pagination
- Sorting kolom `Name / Type / Size` di UI
- Caching ringan backend: TTL in-memory + ETag/If-None-Match

## Dokumentasi Tambahan
- ERD: `docs/ERD.md`
- OpenAPI: `docs/openapi-v1.yaml`
- Backend detail: `apps/backend/README.md`
- Frontend detail: `apps/frontend/README.md`
