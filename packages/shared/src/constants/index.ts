// ─────────────────────────────────────────────
// Platform Config
// ─────────────────────────────────────────────

export const PLATFORM_LABELS: Record<string, string> = {
  GOOGLE_ADS: 'Google Ads',
  META_ADS: 'Meta Ads',
  TIKTOK_ADS: 'TikTok Ads',
}

export const PLATFORM_COLORS: Record<string, string> = {
  GOOGLE_ADS: '#4285F4',
  META_ADS: '#1877F2',
  TIKTOK_ADS: '#000000',
}

// ─────────────────────────────────────────────
// Queue Names
// ─────────────────────────────────────────────

export const QUEUE_NAMES = {
  SYNC_CAMPAIGNS: 'sync-campaigns',
  GENERATE_REPORT: 'generate-report',
  GENERATE_AI_INSIGHT: 'generate-ai-insight',
  SEND_EMAIL: 'send-email',
} as const

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES]

// ─────────────────────────────────────────────
// Cache Keys
// ─────────────────────────────────────────────

export const CACHE_KEYS = {
  DASHBOARD_METRICS: (clientId: string, dateFrom: string, dateTo: string) =>
    `dashboard:${clientId}:${dateFrom}:${dateTo}`,
  CAMPAIGN_LIST: (clientId: string) => `campaigns:${clientId}`,
  CLIENT_SETTINGS: (clientId: string) => `client:${clientId}:settings`,
} as const

export const CACHE_TTL = {
  SHORT: 60,          // 1 minute
  MEDIUM: 300,        // 5 minutes
  LONG: 3600,         // 1 hour
  DAY: 86400,         // 24 hours
} as const

// ─────────────────────────────────────────────
// Metric Labels
// ─────────────────────────────────────────────

export const METRIC_LABELS: Record<string, string> = {
  impressions: 'Impressões',
  clicks: 'Cliques',
  reach: 'Alcance',
  spend: 'Investimento',
  revenue: 'Receita',
  conversions: 'Conversões',
  leads: 'Leads',
  purchases: 'Compras',
  ctr: 'CTR',
  cpc: 'CPC',
  cpm: 'CPM',
  roas: 'ROAS',
  cpa: 'CPA',
  video_views: 'Views de Vídeo',
}

export const METRIC_FORMATS: Record<string, 'number' | 'currency' | 'percent' | 'ratio'> = {
  impressions: 'number',
  clicks: 'number',
  reach: 'number',
  spend: 'currency',
  revenue: 'currency',
  conversions: 'number',
  leads: 'number',
  purchases: 'number',
  ctr: 'percent',
  cpc: 'currency',
  cpm: 'currency',
  roas: 'ratio',
  cpa: 'currency',
  video_views: 'number',
}

// ─────────────────────────────────────────────
// Pagination defaults
// ─────────────────────────────────────────────

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

// ─────────────────────────────────────────────
// Roles hierarchy
// ─────────────────────────────────────────────

export const ROLE_HIERARCHY = {
  SUPER_ADMIN: 4,
  AGENCY_ADMIN: 3,
  AGENCY_MEMBER: 2,
  CLIENT_VIEWER: 1,
} as const

export function hasPermission(userRole: string, requiredRole: string): boolean {
  return (
    (ROLE_HIERARCHY[userRole as keyof typeof ROLE_HIERARCHY] ?? 0) >=
    (ROLE_HIERARCHY[requiredRole as keyof typeof ROLE_HIERARCHY] ?? 0)
  )
}

// ─────────────────────────────────────────────
// Token durations
// ─────────────────────────────────────────────

export const TOKEN_EXPIRY = {
  ACCESS: '15m',
  REFRESH: '30d',
} as const
