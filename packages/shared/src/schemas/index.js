"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaginationSchema = exports.MetricsQuerySchema = exports.CreateReportSchema = exports.UpdateClientSchema = exports.CreateClientSchema = exports.UpdateAgencySchema = exports.CreateAgencySchema = exports.RefreshTokenSchema = exports.RegisterSchema = exports.LoginSchema = void 0;
const zod_1 = require("zod");
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Email inválido'),
    password: zod_1.z.string().min(8, 'Senha deve ter no mínimo 8 caracteres'),
});
exports.RegisterSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Nome deve ter no mínimo 2 caracteres'),
    email: zod_1.z.string().email('Email inválido'),
    password: zod_1.z
        .string()
        .min(8, 'Senha deve ter no mínimo 8 caracteres')
        .regex(/[A-Z]/, 'Senha deve conter ao menos uma letra maiúscula')
        .regex(/[0-9]/, 'Senha deve conter ao menos um número'),
    agency_id: zod_1.z.string().uuid(),
});
exports.RefreshTokenSchema = zod_1.z.object({
    refresh_token: zod_1.z.string(),
});
exports.CreateAgencySchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    slug: zod_1.z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug inválido (apenas letras minúsculas, números e hífens)'),
    plan: zod_1.z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']).optional(),
    white_label_domain: zod_1.z.string().optional(),
});
exports.UpdateAgencySchema = exports.CreateAgencySchema.partial();
exports.CreateClientSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    logo_url: zod_1.z.string().url().optional(),
    industry: zod_1.z.string().optional(),
    settings: zod_1.z
        .object({
        timezone: zod_1.z.string().default('America/Sao_Paulo'),
        currency: zod_1.z.string().default('BRL'),
        fiscal_year_start: zod_1.z.number().int().min(1).max(12).default(1),
    })
        .optional(),
});
exports.UpdateClientSchema = exports.CreateClientSchema.partial();
exports.CreateReportSchema = zod_1.z.object({
    type: zod_1.z.enum(['PERFORMANCE', 'CREATIVE', 'AUDIENCE', 'COMPETITIVE', 'EXECUTIVE']),
    period_start: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    period_end: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
exports.MetricsQuerySchema = zod_1.z.object({
    client_id: zod_1.z.string().uuid(),
    date_from: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    date_to: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    platforms: zod_1.z.array(zod_1.z.enum(['GOOGLE_ADS', 'META_ADS', 'TIKTOK_ADS'])).optional(),
    campaign_ids: zod_1.z.array(zod_1.z.string()).optional(),
    group_by: zod_1.z.enum(['day', 'week', 'month']).default('day'),
    compare: zod_1.z.boolean().default(false),
});
exports.PaginationSchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
    sort: zod_1.z.string().optional(),
    order: zod_1.z.enum(['asc', 'desc']).default('desc'),
});
//# sourceMappingURL=index.js.map