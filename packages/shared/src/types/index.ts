// ─────────────────────────────────────────────
// Enums
// ─────────────────────────────────────────────

export enum Platform {
  GOOGLE_ADS = 'GOOGLE_ADS',
  META_ADS = 'META_ADS',
  TIKTOK_ADS = 'TIKTOK_ADS',
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  AGENCY_ADMIN = 'AGENCY_ADMIN',
  AGENCY_MEMBER = 'AGENCY_MEMBER',
  CLIENT_VIEWER = 'CLIENT_VIEWER',
}

export enum AgencyPlan {
  STARTER = 'STARTER',
  GROWTH = 'GROWTH',
  ENTERPRISE = 'ENTERPRISE',
}

export enum ReportType {
  PERFORMANCE = 'PERFORMANCE',
  CREATIVE = 'CREATIVE',
  AUDIENCE = 'AUDIENCE',
  COMPETITIVE = 'COMPETITIVE',
  EXECUTIVE = 'EXECUTIVE',
}

export enum ReportStatus {
  PENDING = 'PENDING',
  GENERATING = 'GENERATING',
  READY = 'READY',
  FAILED = 'FAILED',
}

export enum JobStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

// ─────────────────────────────────────────────
// Entity Types
// ─────────────────────────────────────────────

export interface Agency {
  id: string
  name: string
  slug: string
  white_label_domain?: string
  plan: AgencyPlan
  brand_settings: BrandSettings
  status: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED'
  created_at: Date
  updated_at: Date
}

export interface BrandSettings {
  logo?: string | null
  primaryColor: string
  secondaryColor: string
  favicon?: string | null
}

export interface Client {
  id: string
  agency_id: string
  name: string
  logo_url?: string | null
  industry?: string | null
  settings: ClientSettings
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'
  created_at: Date
  updated_at: Date
}

export interface ClientSettings {
  timezone: string
  currency: string
  fiscal_year_start: number
}

export interface User {
  id: string
  agency_id: string
  client_id?: string | null
  email: string
  name: string
  role: UserRole
  avatar_url?: string | null
  last_login_at?: Date | null
  created_at: Date
  updated_at: Date
}

export interface OAuthCredential {
  id: string
  client_id: string
  platform: Platform
  ad_account_id: string
  ad_account_name: string
  token_scope?: string | null
  expires_at?: Date | null
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'ERROR'
  last_synced_at?: Date | null
  error_message?: string | null
  created_at: Date
  updated_at: Date
}

export interface CampaignStructure {
  id: string
  client_id: string
  platform: Platform
  campaign_id: string
  campaign_name: string
  campaign_obj: string
  adset_id?: string | null
  adset_name?: string | null
  targeting?: Record<string, unknown> | null
  ad_id?: string | null
  ad_name?: string | null
  creative_url?: string | null
  creative_type?: string | null
  status: string
  created_at: Date
  updated_at: Date
}

export interface MetricDaily {
  id: string
  dim_campaign_id: string
  date: Date
  impressions: number
  clicks: number
  reach: number
  video_views: number
  spend: number          // in currency units (converted from cents)
  revenue: number
  conversions: number
  leads: number
  purchases: number
  ctr: number
  cpc: number
  cpm: number
  roas: number
  cpa: number
}

export interface Report {
  id: string
  client_id: string
  user_id: string
  title: string
  type: ReportType
  date_from: Date
  date_to: Date
  config: ReportConfig
  status: ReportStatus
  pdf_url?: string | null
  generated_at?: Date | null
  created_at: Date
  updated_at: Date
}

export interface ReportConfig {
  platforms?: Platform[]
  campaign_ids?: string[]
  metrics?: MetricKey[]
  group_by?: 'day' | 'week' | 'month'
  compare_period?: boolean
}

export interface AiInsight {
  id: string
  client_id: string
  report_id?: string | null
  prompt: string
  content: string
  model: string
  tokens_used: number
  created_at: Date
}

// ─────────────────────────────────────────────
// API Response Types
// ─────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T
  meta?: {
    total?: number
    page?: number
    limit?: number
    pages?: number
  }
}

export interface ApiError {
  statusCode: number
  message: string
  error?: string
  details?: Record<string, unknown>
}

export interface PaginationParams {
  page?: number
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
}

// ─────────────────────────────────────────────
// Auth Types
// ─────────────────────────────────────────────

export interface JwtPayload {
  sub: string       // user id
  email: string
  role: UserRole
  agency_id: string
  client_id?: string | null
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  expires_in: number
}

export interface LoginResponse {
  tokens: AuthTokens
  user: Omit<User, 'created_at' | 'updated_at'>
}

// ─────────────────────────────────────────────
// Metric Types
// ─────────────────────────────────────────────

export type MetricKey =
  | 'impressions'
  | 'clicks'
  | 'reach'
  | 'spend'
  | 'revenue'
  | 'conversions'
  | 'leads'
  | 'purchases'
  | 'ctr'
  | 'cpc'
  | 'cpm'
  | 'roas'
  | 'cpa'
  | 'video_views'

export interface MetricSummary {
  current: number
  previous?: number
  change_pct?: number
  change_abs?: number
}

export interface DashboardMetrics {
  spend: MetricSummary
  impressions: MetricSummary
  clicks: MetricSummary
  conversions: MetricSummary
  roas: MetricSummary
  ctr: MetricSummary
  cpc: MetricSummary
}

// ─────────────────────────────────────────────
// Queue Job Types
// ─────────────────────────────────────────────

export interface SyncCampaignJobData {
  client_id: string
  credential_id: string
  platform: Platform
  date_from: string  // ISO date string
  date_to: string
  sync_job_id: string
}

export interface GenerateReportJobData {
  report_id: string
  client_id: string
  user_id: string
}

export interface GenerateAiInsightJobData {
  client_id: string
  report_id?: string
  context: string
  user_id: string
}
