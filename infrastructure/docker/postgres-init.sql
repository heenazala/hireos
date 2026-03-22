-- ════════════════════════════════════════════════════════
-- HireOS — PostgreSQL Initialization Script
-- Runs once when the database container first starts.
-- Sets up extensions, performance settings, and test database.
-- ════════════════════════════════════════════════════════

-- ── Extensions ──
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";     -- UUID generation
CREATE EXTENSION IF NOT EXISTS "pg_trgm";       -- Fuzzy text search (ILIKE optimization)
CREATE EXTENSION IF NOT EXISTS "unaccent";      -- Accent-insensitive search
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";  -- Query performance monitoring

-- ── Create test database (for CI/CD) ──
SELECT 'CREATE DATABASE hireos_test OWNER hireos'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'hireos_test')\gexec

-- ── Grant privileges ──
GRANT ALL PRIVILEGES ON DATABASE hireos    TO hireos;
GRANT ALL PRIVILEGES ON DATABASE hireos_test TO hireos;

-- ── Performance settings (applied at session level in init) ──
-- Note: For production, set these in postgresql.conf or environment variables.
-- Here we set them for the session to verify they work:
ALTER SYSTEM SET shared_buffers          = '256MB';
ALTER SYSTEM SET effective_cache_size    = '768MB';
ALTER SYSTEM SET maintenance_work_mem   = '64MB';
ALTER SYSTEM SET checkpoint_completion_target = '0.9';
ALTER SYSTEM SET wal_buffers            = '16MB';
ALTER SYSTEM SET default_statistics_target = '100';
ALTER SYSTEM SET random_page_cost       = '1.1';   -- SSD-optimized
ALTER SYSTEM SET effective_io_concurrency = '200'; -- SSD

-- ── Reload config ──
SELECT pg_reload_conf();

-- ── Create search function for full-text job search ──
-- Used by /api/v1/jobs?search=... to enable fast trigram search on title+description.
CREATE OR REPLACE FUNCTION jobs_search_vector(title TEXT, description TEXT)
RETURNS tsvector AS $$
  SELECT to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
$$ LANGUAGE SQL IMMUTABLE;

-- ── Log that init completed ──
DO $$
BEGIN
  RAISE NOTICE 'HireOS PostgreSQL initialization complete. Database: hireos. Extensions: uuid-ossp, pg_trgm, unaccent.';
END
$$;
