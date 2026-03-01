# Backend

## Stack
- Bun
- Elysia
- TypeScript
- PostgreSQL
- Drizzle ORM (+ raw SQL untuk recursive CTE subtree/merged query)

## Versions
- Bun image: `oven/bun:1.2`
- `elysia@^1.1.20`
- `drizzle-orm@^0.44.6`
- `postgres@^3.4.5`
- `typescript@^5.6.3`

## Layering
- `src/domain`: entities + repository contracts
- `src/application`: services + DTO/mappers + errors
- `src/infrastructure`: DB connection/schema + repository impl + cache
- `src/interface/http`: app, routes, controllers, middleware

## Run
```bash
cd apps/backend
cp .env.example .env
bun install
bun run dev
```

## Check & Test
```bash
bun run check
bun run test
```

## Main Endpoints
- `GET /api/v1/health`
- `GET /api/v1/folders/root`
- `GET /api/v1/folders/:id`
- `GET /api/v1/folders/:id/children`
- `GET /api/v1/folders/search`

## Notes
- Response envelope konsisten: `success/meta/data` atau `success/meta/error`
- ETag + `If-None-Match` didukung di read endpoints
- Caching: repository wrapper TTL in-memory (default 5s)
