-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
-- Enable uuid-ossp
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- Enable pg_trgm for fuzzy search
CREATE EXTENSION IF NOT EXISTS pg_trgm;
