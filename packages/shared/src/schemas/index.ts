import { z } from 'zod'

// ─────────────────────────────────────────────
// Auth Schemas
// ─────────────────────────────────────────────

export const LoginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres'),
})
export type LoginDto = z.infer<typeof LoginSchema>

export const RegisterSchema = z.object({
  name: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres'),
  email: z.string().email('Email inválido'),
  password: z
    .string()
    .min(8, 'Senha deve ter no mínimo 8 caracteres')
    .regex(/[A-Z]/, 'Senha deve conter ao menos uma letra maiúscula')
    .regex(/[0-9]/, 'Senha deve conter ao menos um número'),
  agency_id: z.string().uuid(),
})
export type RegisterDto = z.infer<typeof RegisterSchema>

export const RefreshTokenSchema = z.object({
  refresh_token: z.string(),
})
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>

// ─────────────────────────────────────────────
// Agency Schemas
// ─────────────────────────────────────────────

export const CreateAgencySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug inválido (apenas letras minúsculas, números e hífens)'),
  plan: z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']).optional(),
  white_label_domain: z.string().optional(),
})
export type CreateAgencyDto = z.infer<typeof CreateAgencySchema>

export const UpdateAgencySchema = CreateAgencySchema.partial()
export type UpdateAgencyDto = z.infer<typeof UpdateAgencySchema>

// ─────────────────────────────────────────────
// Client Schemas
// ─────────────────────────────────────────────

export const CreateClientSchema = z.object({
  name: z.string().min(2),
  logo_url: z.string().url().optional(),
  industry: z.string().optional(),
  settings: z
    .object({
      timezone: z.string().default('America/Sao_Paulo'),
      currency: z.string().default('BRL'),
      fiscal_year_start: z.number().int().min(1).max(12).default(1),
    })
    .optional(),
})
export type CreateClientDto = z.infer<typeof CreateClientSchema>

export const UpdateClientSchema = CreateClientSchema.partial()
export type UpdateClientDto = z.infer<typeof UpdateClientSchema>

// ─────────────────────────────────────────────
// Report Schemas
// ─────────────────────────────────────────────

export const CreateReportSchema = z.object({
  title: z.string().min(3),
  type: z.enum(['PERFORMANCE', 'CREATIVE', 'AUDIENCE', 'COMPETITIVE', 'EXECUTIVE']),
  date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  config: z
    .object({
      platforms: z.array(z.enum(['GOOGLE_ADS', 'META_ADS', 'TIKTOK_ADS'])).optional(),
      campaign_ids: z.array(z.string()).optional(),
      metrics: z.array(z.string()).optional(),
      group_by: z.enum(['day', 'week', 'month']).optional(),
      compare_period: z.boolean().optional(),
    })
    .optional(),
})
export type CreateReportDto = z.infer<typeof CreateReportSchema>

// ─────────────────────────────────────────────
// Metrics Query Schema
// ─────────────────────────────────────────────

export const MetricsQuerySchema = z.object({
  client_id: z.string().uuid(),
  date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  platforms: z.array(z.enum(['GOOGLE_ADS', 'META_ADS', 'TIKTOK_ADS'])).optional(),
  campaign_ids: z.array(z.string()).optional(),
  group_by: z.enum(['day', 'week', 'month']).default('day'),
  compare: z.boolean().default(false),
})
export type MetricsQueryDto = z.infer<typeof MetricsQuerySchema>

// ─────────────────────────────────────────────
// Pagination Schema
// ─────────────────────────────────────────────

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
})
export type PaginationDto = z.infer<typeof PaginationSchema>
