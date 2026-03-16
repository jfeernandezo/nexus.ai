"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOKEN_EXPIRY = exports.ROLE_HIERARCHY = exports.MAX_PAGE_SIZE = exports.DEFAULT_PAGE_SIZE = exports.METRIC_FORMATS = exports.METRIC_LABELS = exports.CACHE_TTL = exports.CACHE_KEYS = exports.QUEUE_NAMES = exports.PLATFORM_COLORS = exports.PLATFORM_LABELS = void 0;
exports.hasPermission = hasPermission;
exports.PLATFORM_LABELS = {
    GOOGLE_ADS: 'Google Ads',
    META_ADS: 'Meta Ads',
    TIKTOK_ADS: 'TikTok Ads',
};
exports.PLATFORM_COLORS = {
    GOOGLE_ADS: '#4285F4',
    META_ADS: '#1877F2',
    TIKTOK_ADS: '#000000',
};
exports.QUEUE_NAMES = {
    SYNC_CAMPAIGNS: 'sync-campaigns',
    GENERATE_REPORT: 'generate-report',
    GENERATE_AI_INSIGHT: 'generate-ai-insight',
    SEND_EMAIL: 'send-email',
};
exports.CACHE_KEYS = {
    DASHBOARD_METRICS: (clientId, dateFrom, dateTo) => `dashboard:${clientId}:${dateFrom}:${dateTo}`,
    CAMPAIGN_LIST: (clientId) => `campaigns:${clientId}`,
    CLIENT_SETTINGS: (clientId) => `client:${clientId}:settings`,
};
exports.CACHE_TTL = {
    SHORT: 60,
    MEDIUM: 300,
    LONG: 3600,
    DAY: 86400,
};
exports.METRIC_LABELS = {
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
};
exports.METRIC_FORMATS = {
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
};
exports.DEFAULT_PAGE_SIZE = 20;
exports.MAX_PAGE_SIZE = 100;
exports.ROLE_HIERARCHY = {
    SUPER_ADMIN: 4,
    AGENCY_ADMIN: 3,
    AGENCY_MEMBER: 2,
    CLIENT_VIEWER: 1,
};
function hasPermission(userRole, requiredRole) {
    return ((exports.ROLE_HIERARCHY[userRole] ?? 0) >=
        (exports.ROLE_HIERARCHY[requiredRole] ?? 0));
}
exports.TOKEN_EXPIRY = {
    ACCESS: '15m',
    REFRESH: '30d',
};
//# sourceMappingURL=index.js.map