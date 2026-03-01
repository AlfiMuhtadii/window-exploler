# Phase A ERD (PostgreSQL/MySQL Compatible Baseline)

## Scope

Phase A defines a reviewer-friendly, cross-DB baseline schema for a Windows Explorer-like app:

- `folders` uses adjacency list (`parent_id -> folders.id`) for unlimited depth
- `files` is included as bonus-ready support for right panel file listing
- indexing is focused on direct-children queries (tree lazy-load + right panel)
- `path` and `depth` are optional scalability bonuses, not required for MVP

## ERD

```mermaid
erDiagram
    folders ||--o{ folders : "parent_id"
    folders ||--o{ files : "folder_id"

    folders {
        bigint id PK
        varchar name
        bigint parent_id FK "nullable for root"
        varchar path "optional bonus (materialized path)"
        int depth "optional bonus"
        timestamp created_at
        timestamp updated_at
    }

    files {
        bigint id PK
        bigint folder_id FK
        varchar name
        bigint size_bytes
        varchar mime_type
        timestamp created_at
        timestamp updated_at
    }
```

## Design Notes (Firm)

- Adjacency list is sufficient for unlimited depth.
- It matches MVP query patterns:
  - load root folders
  - load direct children when expanding a node
  - load direct children for the right panel
- Materialized path (`path`) is optional for faster subtree/search queries and is a scalability bonus, not mandatory for MVP.

## Tables

### `folders`

- `id` (`BIGINT`) - use one type consistently across the app
- `name` (`VARCHAR`)
- `parent_id` (`BIGINT NULL`) - self-referencing FK to `folders.id`
- `path` (`VARCHAR`, optional bonus)
- `depth` (`INT`, optional bonus)
- `created_at`, `updated_at`

### `files` (bonus)

- `id`
- `folder_id` (FK to `folders.id`)
- `name`
- `size_bytes` (`BIGINT`)
- `mime_type` (`VARCHAR`)
- `created_at`, `updated_at`

## Required Indexing (Reviewer-Facing)

Mandatory indexes:

- `folders(parent_id)` -> accelerates children listing
- `folders(parent_id, name)` -> accelerates sorted/filter children listing
- `files(folder_id)` -> accelerates file listing in right panel

Mandatory uniqueness:

- `UNIQUE(parent_id, name)` -> prevents duplicate sibling folder names

Bonus index (if using materialized path):

- `folders(path)` index (BTREE / DB-specific strategy for prefix queries)

## Query Paths (MVP)

1. Root folders
```sql
SELECT id, name, parent_id
FROM folders
WHERE parent_id IS NULL
ORDER BY name
LIMIT :limit OFFSET :offset;
```

2. Direct child folders (tree expand / right panel folders)
```sql
SELECT id, name, parent_id
FROM folders
WHERE parent_id = :folder_id
ORDER BY name
LIMIT :limit OFFSET :offset;
```

3. Direct files in folder (bonus)
```sql
SELECT id, folder_id, name, size_bytes, mime_type
FROM files
WHERE folder_id = :folder_id
ORDER BY name
LIMIT :limit OFFSET :offset;
```

## Compatibility Note (Important)

`UNIQUE(parent_id, name)` is correct for sibling uniqueness, but in both PostgreSQL and MySQL, `NULL` handling can allow duplicate root folder names (`parent_id IS NULL`).

Practical options:

- MVP: accept this and validate root-name uniqueness in application/service layer
- Later: add DB-specific strategy for strict root uniqueness

This should be documented explicitly because reviewers usually look for this detail.

## PostgreSQL Optimization Profile (Bonus, Not Baseline)

If targeting PostgreSQL only, you can add:

- trigram search (`pg_trgm`) for fast `LIKE/ILIKE` name search
- partial unique indexes for stricter case-insensitive root/sibling uniqueness
- recursive CTE search optimizations for subtree search

These are improvements on top of the cross-DB baseline, not required for MVP.

## Deliverables in Phase A

- Migration (current PostgreSQL implementation): `db/migrations/001_init_postgres.sql`
- Seed (current PostgreSQL implementation): `db/seeds/001_sample_data_postgres.sql`
- ERD doc (this file): `docs/ERD.md`

