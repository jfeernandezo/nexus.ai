-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- CreateEnum
CREATE TYPE "AgencyPlan" AS ENUM ('STARTER', 'GROWTH', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "AgencyStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ClientStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'AGENCY_ADMIN', 'AGENCY_MEMBER', 'CLIENT_VIEWER');

-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('GOOGLE_ADS', 'META_ADS', 'TIKTOK_ADS');

-- CreateEnum
CREATE TYPE "OAuthStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED', 'ERROR');

-- CreateEnum
CREATE TYPE "CampaignObjective" AS ENUM ('AWARENESS', 'TRAFFIC', 'ENGAGEMENT', 'LEADS', 'APP_PROMOTION', 'SALES', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('PERFORMANCE', 'CREATIVE', 'AUDIENCE', 'COMPETITIVE', 'EXECUTIVE');

-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('MANUAL', 'URL', 'UPLOAD', 'API');

-- CreateEnum
CREATE TYPE "KnowledgeStatus" AS ENUM ('PENDING', 'PROCESSING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "SyncLogStatus" AS ENUM ('RUNNING', 'SUCCESS', 'FAILED');

-- CreateTable
CREATE TABLE "agencies" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "white_label_domain" TEXT,
    "plan" "AgencyPlan" NOT NULL DEFAULT 'STARTER',
    "brand_settings" JSONB NOT NULL DEFAULT '{}',
    "status" "AgencyStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clients" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "agency_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "logo_url" TEXT,
    "industry" TEXT,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "status" "ClientStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "agency_id" UUID NOT NULL,
    "client_id" UUID,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "password_hash" TEXT NOT NULL,
    "avatar_url" TEXT,
    "last_login_at" TIMESTAMP(3),
    "email_verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oauth_credentials" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "client_id" UUID NOT NULL,
    "platform" "Platform" NOT NULL,
    "ad_account_id" TEXT NOT NULL,
    "ad_account_name" TEXT NOT NULL,
    "access_token" TEXT NOT NULL,
    "refresh_token" TEXT,
    "token_scope" TEXT,
    "expires_at" TIMESTAMP(3),
    "status" "OAuthStatus" NOT NULL DEFAULT 'ACTIVE',
    "last_synced_at" TIMESTAMP(3),
    "error_message" TEXT,
    "onboarding_summary" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "oauth_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dim_campaign_structure" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "client_id" UUID NOT NULL,
    "platform" "Platform" NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "campaign_name" TEXT NOT NULL,
    "campaign_obj" "CampaignObjective" NOT NULL DEFAULT 'OTHER',
    "adset_id" TEXT,
    "adset_name" TEXT,
    "targeting" JSONB,
    "ad_id" TEXT,
    "ad_name" TEXT,
    "creative_type" TEXT,
    "creative_url" TEXT,
    "headline" TEXT,
    "description" TEXT,
    "first_seen_at" DATE,
    "last_seen_at" DATE,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dim_campaign_structure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fact_performance" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "client_id" UUID NOT NULL,
    "platform" "Platform" NOT NULL,
    "ad_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "impressions" BIGINT NOT NULL DEFAULT 0,
    "clicks" BIGINT NOT NULL DEFAULT 0,
    "reach" BIGINT NOT NULL DEFAULT 0,
    "frequency" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "spend" DECIMAL(18,6) NOT NULL DEFAULT 0,
    "conversion_value" DECIMAL(18,6) NOT NULL DEFAULT 0,
    "conversions" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "video_views" BIGINT NOT NULL DEFAULT 0,
    "video_p25" BIGINT NOT NULL DEFAULT 0,
    "video_p50" BIGINT NOT NULL DEFAULT 0,
    "video_p75" BIGINT NOT NULL DEFAULT 0,
    "video_p100" BIGINT NOT NULL DEFAULT 0,
    "ctr" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "cpc" DECIMAL(18,6) NOT NULL DEFAULT 0,
    "cpm" DECIMAL(18,6) NOT NULL DEFAULT 0,
    "roas" DECIMAL(10,4) NOT NULL DEFAULT 0,
    "cpa" DECIMAL(18,6) NOT NULL DEFAULT 0,
    "collected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fact_performance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_documents" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "client_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "source_type" "SourceType" NOT NULL,
    "source_url" TEXT,
    "version_group" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "chunk_count" INTEGER NOT NULL DEFAULT 0,
    "status" "KnowledgeStatus" NOT NULL DEFAULT 'PENDING',
    "error_msg" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_embeddings" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "document_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "chunk_text" TEXT NOT NULL,
    "embedding" vector(1536),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_embeddings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_settings" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "agency_id" UUID NOT NULL,
    "llm_provider" TEXT NOT NULL,
    "llm_model" TEXT NOT NULL,
    "api_key" TEXT NOT NULL,
    "embed_provider" TEXT NOT NULL,
    "embed_model" TEXT NOT NULL,
    "embed_api_key" TEXT NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_feedback" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "client_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "rating" INTEGER,
    "correction" TEXT,
    "is_golden" BOOLEAN NOT NULL DEFAULT false,
    "embedding" vector(1536),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "success_cases" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "client_id" UUID NOT NULL,
    "platform" "Platform" NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "campaign_name" TEXT NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "roas" DECIMAL(10,4) NOT NULL,
    "cpa" DECIMAL(18,6) NOT NULL,
    "total_spend" DECIMAL(18,6) NOT NULL,
    "summary" TEXT NOT NULL,
    "targeting_json" JSONB NOT NULL DEFAULT '{}',
    "embedding" vector(1536),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "success_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_logs" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "credential_id" UUID NOT NULL,
    "status" "SyncLogStatus" NOT NULL,
    "records_synced" INTEGER NOT NULL DEFAULT 0,
    "error_msg" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "client_id" UUID NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "type" "ReportType" NOT NULL,
    "file_url" TEXT,
    "generated_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agencies_slug_key" ON "agencies"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "agencies_white_label_domain_key" ON "agencies"("white_label_domain");

-- CreateIndex
CREATE INDEX "agencies_slug_idx" ON "agencies"("slug");

-- CreateIndex
CREATE INDEX "agencies_status_idx" ON "agencies"("status");

-- CreateIndex
CREATE INDEX "clients_agency_id_idx" ON "clients"("agency_id");

-- CreateIndex
CREATE INDEX "clients_status_idx" ON "clients"("status");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_agency_id_idx" ON "users"("agency_id");

-- CreateIndex
CREATE INDEX "users_client_id_idx" ON "users"("client_id");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_token_hash_idx" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "oauth_credentials_client_id_idx" ON "oauth_credentials"("client_id");

-- CreateIndex
CREATE INDEX "oauth_credentials_platform_idx" ON "oauth_credentials"("platform");

-- CreateIndex
CREATE INDEX "oauth_credentials_status_idx" ON "oauth_credentials"("status");

-- CreateIndex
CREATE UNIQUE INDEX "oauth_credentials_client_id_platform_ad_account_id_key" ON "oauth_credentials"("client_id", "platform", "ad_account_id");

-- CreateIndex
CREATE INDEX "dim_campaign_structure_client_id_idx" ON "dim_campaign_structure"("client_id");

-- CreateIndex
CREATE INDEX "dim_campaign_structure_platform_idx" ON "dim_campaign_structure"("platform");

-- CreateIndex
CREATE INDEX "dim_campaign_structure_campaign_id_idx" ON "dim_campaign_structure"("campaign_id");

-- CreateIndex
CREATE INDEX "dim_campaign_structure_ad_id_idx" ON "dim_campaign_structure"("ad_id");

-- CreateIndex
CREATE INDEX "dim_campaign_structure_status_idx" ON "dim_campaign_structure"("status");

-- CreateIndex
CREATE UNIQUE INDEX "dim_campaign_structure_client_id_platform_campaign_id_adset_key" ON "dim_campaign_structure"("client_id", "platform", "campaign_id", "adset_id", "ad_id");

-- CreateIndex
CREATE INDEX "fact_performance_client_id_idx" ON "fact_performance"("client_id");

-- CreateIndex
CREATE INDEX "fact_performance_platform_idx" ON "fact_performance"("platform");

-- CreateIndex
CREATE INDEX "fact_performance_ad_id_idx" ON "fact_performance"("ad_id");

-- CreateIndex
CREATE INDEX "fact_performance_date_idx" ON "fact_performance"("date");

-- CreateIndex
CREATE INDEX "fact_performance_client_id_date_idx" ON "fact_performance"("client_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "fact_performance_client_id_platform_ad_id_date_key" ON "fact_performance"("client_id", "platform", "ad_id", "date");

-- CreateIndex
CREATE INDEX "knowledge_documents_client_id_idx" ON "knowledge_documents"("client_id");

-- CreateIndex
CREATE INDEX "knowledge_documents_status_idx" ON "knowledge_documents"("status");

-- CreateIndex
CREATE INDEX "knowledge_documents_is_active_idx" ON "knowledge_documents"("is_active");

-- CreateIndex
CREATE INDEX "knowledge_documents_source_type_idx" ON "knowledge_documents"("source_type");

-- CreateIndex
CREATE INDEX "document_embeddings_document_id_idx" ON "document_embeddings"("document_id");

-- CreateIndex
CREATE INDEX "document_embeddings_client_id_idx" ON "document_embeddings"("client_id");

-- CreateIndex
CREATE INDEX "document_embeddings_chunk_index_idx" ON "document_embeddings"("chunk_index");

-- CreateIndex
CREATE INDEX "ai_settings_agency_id_idx" ON "ai_settings"("agency_id");

-- CreateIndex
CREATE UNIQUE INDEX "ai_settings_agency_id_key" ON "ai_settings"("agency_id");

-- CreateIndex
CREATE INDEX "ai_feedback_client_id_idx" ON "ai_feedback"("client_id");

-- CreateIndex
CREATE INDEX "ai_feedback_user_id_idx" ON "ai_feedback"("user_id");

-- CreateIndex
CREATE INDEX "ai_feedback_is_golden_idx" ON "ai_feedback"("is_golden");

-- CreateIndex
CREATE INDEX "ai_feedback_rating_idx" ON "ai_feedback"("rating");

-- CreateIndex
CREATE INDEX "success_cases_client_id_idx" ON "success_cases"("client_id");

-- CreateIndex
CREATE INDEX "success_cases_platform_idx" ON "success_cases"("platform");

-- CreateIndex
CREATE INDEX "success_cases_campaign_id_idx" ON "success_cases"("campaign_id");

-- CreateIndex
CREATE INDEX "success_cases_period_start_period_end_idx" ON "success_cases"("period_start", "period_end");

-- CreateIndex
CREATE INDEX "sync_logs_credential_id_idx" ON "sync_logs"("credential_id");

-- CreateIndex
CREATE INDEX "sync_logs_status_idx" ON "sync_logs"("status");

-- CreateIndex
CREATE INDEX "sync_logs_started_at_idx" ON "sync_logs"("started_at");

-- CreateIndex
CREATE INDEX "reports_client_id_idx" ON "reports"("client_id");

-- CreateIndex
CREATE INDEX "reports_generated_by_idx" ON "reports"("generated_by");

-- CreateIndex
CREATE INDEX "reports_type_idx" ON "reports"("type");

-- CreateIndex
CREATE INDEX "reports_period_start_period_end_idx" ON "reports"("period_start", "period_end");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oauth_credentials" ADD CONSTRAINT "oauth_credentials_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dim_campaign_structure" ADD CONSTRAINT "dim_campaign_structure_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fact_performance" ADD CONSTRAINT "fact_performance_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knowledge_documents" ADD CONSTRAINT "knowledge_documents_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knowledge_documents" ADD CONSTRAINT "knowledge_documents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_embeddings" ADD CONSTRAINT "document_embeddings_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "knowledge_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_settings" ADD CONSTRAINT "ai_settings_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_feedback" ADD CONSTRAINT "ai_feedback_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_feedback" ADD CONSTRAINT "ai_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "success_cases" ADD CONSTRAINT "success_cases_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_logs" ADD CONSTRAINT "sync_logs_credential_id_fkey" FOREIGN KEY ("credential_id") REFERENCES "oauth_credentials"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_generated_by_fkey" FOREIGN KEY ("generated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
