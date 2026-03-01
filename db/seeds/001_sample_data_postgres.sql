-- Sample seed with multiple roots, wide siblings, and deep nesting.
-- Safe to rerun in local dev.

BEGIN;

TRUNCATE TABLE files RESTART IDENTITY CASCADE;
TRUNCATE TABLE folders RESTART IDENTITY CASCADE;

INSERT INTO folders (id, parent_id, name) VALUES
    (1, NULL, 'Company'),
    (2, NULL, 'Engineering'),
    (3, NULL, 'Personal'),
    (4, NULL, 'Archive');

INSERT INTO folders (id, parent_id, name) VALUES
    (10, 1, 'Finance'),
    (11, 1, 'HR'),
    (12, 1, 'Legal'),
    (13, 1, 'Operations');

INSERT INTO folders (id, parent_id, name) VALUES
    (20, 2, 'Backend'),
    (21, 2, 'Frontend'),
    (22, 2, 'QA'),
    (23, 2, 'Platform'),
    (24, 2, 'Data');

INSERT INTO folders (id, parent_id, name) VALUES
    (30, 20, 'Services'),
    (31, 20, 'Repositories'),
    (32, 20, 'Tests'),
    (33, 20, 'Migrations'),
    (34, 20, 'Docs');

INSERT INTO folders (id, parent_id, name) VALUES
    (40, 21, 'Components'),
    (41, 21, 'Pages'),
    (42, 21, 'Composables'),
    (43, 21, 'Tests');

INSERT INTO folders (id, parent_id, name) VALUES
    (50, 3, 'Photos'),
    (51, 3, 'Documents'),
    (52, 3, 'Projects');

INSERT INTO folders (id, parent_id, name) VALUES
    (60, 50, '2024'),
    (61, 50, '2025'),
    (62, 50, 'Trips');

-- Deep chain to validate unlimited nesting behavior and recursion UI.
INSERT INTO folders (id, parent_id, name) VALUES
    (70, 23, 'k8s'),
    (71, 70, 'clusters'),
    (72, 71, 'prod'),
    (73, 72, 'manifests'),
    (74, 73, 'apps'),
    (75, 74, 'explorer-service'),
    (76, 75, 'releases');

-- Wider branch under Archive for pagination simulation.
INSERT INTO folders (id, parent_id, name) VALUES
    (80, 4, '2021'),
    (81, 4, '2022'),
    (82, 4, '2023'),
    (83, 4, '2024'),
    (84, 4, '2025'),
    (85, 4, 'Imports'),
    (86, 4, 'Exports'),
    (87, 4, 'Snapshots'),
    (88, 4, 'Backups'),
    (89, 4, 'Legacy');

INSERT INTO files (folder_id, name, extension, mime_type, size_bytes) VALUES
    (10, 'budget-q1.xlsx', 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 148320),
    (10, 'budget-q2.xlsx', 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 152981),
    (11, 'employee-handbook.pdf', 'pdf', 'application/pdf', 842019),
    (12, 'nda-template.docx', 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 65720),
    (20, 'README.md', 'md', 'text/markdown', 2480),
    (30, 'folder.service.ts', 'ts', 'text/typescript', 9140),
    (31, 'folder.repository.ts', 'ts', 'text/typescript', 7311),
    (32, 'folder.service.spec.ts', 'ts', 'text/typescript', 5120),
    (40, 'FolderTree.vue', 'vue', 'text/plain', 12345),
    (41, 'ExplorerPage.vue', 'vue', 'text/plain', 18762),
    (51, 'passport-scan.pdf', 'pdf', 'application/pdf', 238001),
    (61, 'beach.png', 'png', 'image/png', 987234),
    (76, 'release-notes.txt', 'txt', 'text/plain', 3201),
    (88, 'snapshot-2025-12-31.tar.gz', 'gz', 'application/gzip', 142398123);

-- Sync identity sequences after explicit IDs.
SELECT setval(pg_get_serial_sequence('folders', 'id'), (SELECT COALESCE(MAX(id), 1) FROM folders), true);
SELECT setval(pg_get_serial_sequence('files', 'id'), (SELECT COALESCE(MAX(id), 1) FROM files), true);

COMMIT;

