-- ================================================================
-- Nexus — PostgreSQL Init Script
-- Executado uma vez na criação do container
-- ================================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ================================================================
-- Índices vetoriais são criados via:
-- infra/postgres/create_vector_indexes.sql (após prisma migrate)
-- ================================================================
