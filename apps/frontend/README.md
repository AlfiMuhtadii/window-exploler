# Frontend

## Stack
- Vue 3 Composition API
- Vite
- TypeScript

## Versions
- `vue@^3.5.13`
- `vite@^5.4.10`
- `typescript@^5.6.3`
- `vitest@^2.1.8`
- `@playwright/test@^1.54.2`

## Fitur Utama
- Layout 2 panel ala Explorer
- Expand/collapse + lazy-load children
- Right panel list view `Name / Type / Size`
- Sorting kolom (`Name`, `Type`, `Size`)


## Run
```bash
cd apps/frontend
cp .env.example .env
bun install
bun run dev --host 0.0.0.0 --port 5173
```

## Type Check
```bash
bun run check
```

## Test
Unit/E2E tersedia pada:
- `test/FolderNode.spec.ts`
- `test/e2e/explorer.spec.ts`

