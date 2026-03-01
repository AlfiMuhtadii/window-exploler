\echo 'Applying schema migration...'
\i /workspace/db/migrations/001_init_postgres.sql
\echo 'Applying sample seed...'
\i /workspace/db/seeds/001_sample_data_postgres.sql

