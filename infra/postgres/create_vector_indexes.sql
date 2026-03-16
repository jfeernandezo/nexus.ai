-- ================================================================
-- Nexus — Índices Vetoriais (pgvector)
-- Execute APÓS: pnpm db:migrate
-- Comando: docker exec -i nexus_postgres psql -U nexus nexus_db < infra/postgres/create_vector_indexes.sql
-- ================================================================

-- document_embeddings
ALTER TABLE document_embeddings
  ADD COLUMN IF NOT EXISTS embedding vector(1536);

CREATE INDEX IF NOT EXISTS idx_doc_embed_cosine
  ON document_embeddings
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- ai_feedback
ALTER TABLE ai_feedback
  ADD COLUMN IF NOT EXISTS embedding vector(1536);

CREATE INDEX IF NOT EXISTS idx_ai_feedback_cosine
  ON ai_feedback
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- success_cases
ALTER TABLE success_cases
  ADD COLUMN IF NOT EXISTS embedding vector(1536);

CREATE INDEX IF NOT EXISTS idx_success_cases_cosine
  ON success_cases
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Índice pg_trgm para busca textual em chunk_text
CREATE INDEX IF NOT EXISTS idx_doc_embed_chunk_trgm
  ON document_embeddings
  USING gin (chunk_text gin_trgm_ops);

SELECT 'Vector indexes created successfully.' AS status;
