-- Sample files for existing folders.
-- Safe to run multiple times (case-insensitive duplicate check).

BEGIN;

INSERT INTO files (folder_id, name, extension, mime_type, size_bytes)
SELECT f.id, 'readme.md', 'md', 'text/markdown', 2048
FROM folders f
WHERE f.name = 'Backend'
  AND NOT EXISTS (
    SELECT 1
    FROM files x
    WHERE x.folder_id = f.id
      AND LOWER(x.name) = LOWER('readme.md')
  );

INSERT INTO files (folder_id, name, extension, mime_type, size_bytes)
SELECT f.id, 'architecture.pdf', 'pdf', 'application/pdf', 842019
FROM folders f
WHERE f.name = 'Engineering'
  AND NOT EXISTS (
    SELECT 1
    FROM files x
    WHERE x.folder_id = f.id
      AND LOWER(x.name) = LOWER('architecture.pdf')
  );

INSERT INTO files (folder_id, name, extension, mime_type, size_bytes)
SELECT f.id, 'budget.xlsx', 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 148320
FROM folders f
WHERE f.name = 'Finance'
  AND NOT EXISTS (
    SELECT 1
    FROM files x
    WHERE x.folder_id = f.id
      AND LOWER(x.name) = LOWER('budget.xlsx')
  );

COMMIT;

