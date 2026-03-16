import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { randomBytes } from 'crypto'
import { PrismaService } from '../prisma/prisma.service'
import { RedisService } from '../redis/redis.service'
import { EncryptionService } from './encryption.service'

export type OAuthPlatform = 'google' | 'meta' | 'tiktok'

const STATE_TTL = 600 // 10 minutes

@Injectable()
export class IntegrationsService {
  private readonly logger = new Logger(IntegrationsService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly encryption: EncryptionService,
    private readonly config: ConfigService,
  ) {}

  // ─────────────────────────────────────────────────────────
  // Connect — generates OAuth URL + stores state nonce
  // ─────────────────────────────────────────────────────────

  async getConnectUrl(platform: OAuthPlatform, clientId: string): Promise<string> {
    const nonce = randomBytes(16).toString('hex')
    await this.redis.set(`nexus:oauth:state:${nonce}`, clientId, STATE_TTL)

    const redirectUri = this.buildRedirectUri(platform)

    switch (platform) {
      case 'google': return this.buildGoogleUrl(nonce, redirectUri)
      case 'meta':   return this.buildMetaUrl(nonce, redirectUri)
      case 'tiktok': return this.buildTikTokUrl(nonce, redirectUri)
    }
  }

  private buildRedirectUri(platform: OAuthPlatform): string {
    const appUrl = this.config.get('APP_URL', 'http://localhost:3000')
    return `${appUrl}/auth/callback/${platform}`
  }

  private buildGoogleUrl(state: string, redirectUri: string): string {
    const u = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    u.searchParams.set('client_id', this.config.get('GOOGLE_CLIENT_ID', ''))
    u.searchParams.set('redirect_uri', redirectUri)
    u.searchParams.set('response_type', 'code')
    u.searchParams.set('scope', 'https://www.googleapis.com/auth/adwords')
    u.searchParams.set('state', state)
    u.searchParams.set('access_type', 'offline')
    u.searchParams.set('prompt', 'consent') // always get refresh_token
    return u.toString()
  }

  private buildMetaUrl(state: string, redirectUri: string): string {
    const u = new URL('https://www.facebook.com/v19.0/dialog/oauth')
    u.searchParams.set('client_id', this.config.get('META_APP_ID', ''))
    u.searchParams.set('redirect_uri', redirectUri)
    u.searchParams.set('response_type', 'code')
    u.searchParams.set('scope', 'ads_management,ads_read,business_management,read_insights')
    u.searchParams.set('state', state)
    return u.toString()
  }

  private buildTikTokUrl(state: string, redirectUri: string): string {
    const u = new URL('https://business-api.tiktok.com/portal/auth')
    u.searchParams.set('app_id', this.config.get('TIKTOK_APP_ID', ''))
    u.searchParams.set('redirect_uri', redirectUri)
    u.searchParams.set('state', state)
    return u.toString()
  }

  // ─────────────────────────────────────────────────────────
  // Callback — validates state, exchanges code, persists
  // ─────────────────────────────────────────────────────────

  async handleCallback(platform: OAuthPlatform, code: string, state: string) {
    const clientId = await this.redis.get(`nexus:oauth:state:${state}`)
    if (!clientId) throw new BadRequestException('Estado OAuth inválido ou expirado. Tente conectar novamente.')
    await this.redis.del(`nexus:oauth:state:${state}`)

    const redirectUri = this.buildRedirectUri(platform)

    switch (platform) {
      case 'google': return this.handleGoogle(code, clientId, redirectUri)
      case 'meta':   return this.handleMeta(code, clientId, redirectUri)
      case 'tiktok': return this.handleTikTok(code, clientId, redirectUri)
    }
  }

  // ─────────────────────────────────────────────────────────
  // Google Ads
  // ─────────────────────────────────────────────────────────

  private async handleGoogle(code: string, clientId: string, redirectUri: string) {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.config.get('GOOGLE_CLIENT_ID', ''),
        client_secret: this.config.get('GOOGLE_CLIENT_SECRET', ''),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    })

    if (!tokenRes.ok) {
      throw new BadRequestException(`Falha ao obter token Google: ${await tokenRes.text()}`)
    }

    const tokens = await tokenRes.json() as any
    const accessToken: string  = tokens.access_token
    const refreshToken: string = tokens.refresh_token
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000)

    // Test: list accessible customers and get campaign summary
    let adAccountId   = 'pending'
    let adAccountName = 'Google Ads Account'
    let onboardingSummary: Record<string, unknown> = { platform: 'google', accounts: [] }

    try {
      const customersRes = await fetch(
        'https://googleads.googleapis.com/v17/customers:listAccessibleCustomers',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'developer-token': this.config.get('GOOGLE_ADS_DEVELOPER_TOKEN', ''),
          },
        },
      )

      if (customersRes.ok) {
        const customers = await customersRes.json() as any
        const resourceNames: string[] = customers.resourceNames ?? []
        adAccountId = resourceNames[0]?.split('/')[1] ?? 'pending'

        if (adAccountId !== 'pending') {
          const summary = await this.fetchGoogleCampaigns(accessToken, adAccountId)
          adAccountName = summary.accountName ?? `Customer ${adAccountId}`
          onboardingSummary = {
            platform: 'google',
            customer_id: adAccountId,
            account_name: adAccountName,
            all_accounts: resourceNames.map((r) => r.split('/')[1]),
            top_campaigns: summary.campaigns,
            fetched_at: new Date().toISOString(),
          }
        }
      }
    } catch (err) {
      this.logger.warn('Google onboarding summary failed (non-fatal):', err)
    }

    return this.upsertCredential({
      clientId,
      platform: 'GOOGLE_ADS',
      adAccountId,
      adAccountName,
      accessToken,
      refreshToken,
      tokenScope: 'https://www.googleapis.com/auth/adwords',
      expiresAt,
      onboardingSummary,
    })
  }

  private async fetchGoogleCampaigns(accessToken: string, customerId: string) {
    try {
      const devToken = this.config.get('GOOGLE_ADS_DEVELOPER_TOKEN', '')
      const query = `
        SELECT
          customer.descriptive_name,
          campaign.name,
          campaign.status,
          metrics.cost_micros,
          metrics.impressions,
          metrics.clicks,
          metrics.ctr
        FROM campaign
        WHERE segments.date DURING LAST_7_DAYS
          AND campaign.status = 'ENABLED'
        ORDER BY metrics.cost_micros DESC
        LIMIT 5
      `
      const res = await fetch(
        `https://googleads.googleapis.com/v17/customers/${customerId}/googleAds:search`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'developer-token': devToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ query }),
        },
      )

      if (!res.ok) return { accountName: null, campaigns: [] }

      const data = await res.json() as any
      const results: any[] = data.results ?? []

      return {
        accountName: results[0]?.customer?.descriptiveName ?? null,
        campaigns: results.map((r) => ({
          name: r.campaign?.name,
          status: r.campaign?.status,
          spend_7d: (Number(r.metrics?.costMicros ?? 0) / 1_000_000).toFixed(2),
          impressions: Number(r.metrics?.impressions ?? 0),
          clicks: Number(r.metrics?.clicks ?? 0),
          ctr: ((Number(r.metrics?.ctr ?? 0)) * 100).toFixed(2) + '%',
        })),
      }
    } catch {
      return { accountName: null, campaigns: [] }
    }
  }

  // ─────────────────────────────────────────────────────────
  // Meta Ads
  // ─────────────────────────────────────────────────────────

  private async handleMeta(code: string, clientId: string, redirectUri: string) {
    // Step 1: short-lived token (~1h)
    const shortUrl = new URL('https://graph.facebook.com/v19.0/oauth/access_token')
    shortUrl.searchParams.set('client_id', this.config.get('META_APP_ID', ''))
    shortUrl.searchParams.set('client_secret', this.config.get('META_APP_SECRET', ''))
    shortUrl.searchParams.set('redirect_uri', redirectUri)
    shortUrl.searchParams.set('code', code)

    const shortRes = await fetch(shortUrl.toString())
    if (!shortRes.ok) {
      throw new BadRequestException(`Falha ao obter token Meta: ${await shortRes.text()}`)
    }
    const { access_token: shortToken } = await shortRes.json() as any

    // Step 2: exchange for long-lived token (~60d)
    const longUrl = new URL('https://graph.facebook.com/v19.0/oauth/access_token')
    longUrl.searchParams.set('grant_type', 'fb_exchange_token')
    longUrl.searchParams.set('client_id', this.config.get('META_APP_ID', ''))
    longUrl.searchParams.set('client_secret', this.config.get('META_APP_SECRET', ''))
    longUrl.searchParams.set('fb_exchange_token', shortToken)

    const longRes = await fetch(longUrl.toString())
    if (!longRes.ok) {
      throw new BadRequestException(`Falha ao obter token longo Meta: ${await longRes.text()}`)
    }
    const longData = await longRes.json() as any
    const accessToken: string = longData.access_token
    const expiresAt = new Date(Date.now() + (longData.expires_in ?? 5_184_000) * 1000)

    // Test: get ad accounts + 7-day insights
    let adAccountId   = 'pending'
    let adAccountName = 'Meta Ads Account'
    let onboardingSummary: Record<string, unknown> = { platform: 'meta', ad_accounts: [] }

    try {
      const accountsRes = await fetch(
        `https://graph.facebook.com/v19.0/me/adaccounts?fields=id,name,account_status,currency&access_token=${accessToken}`,
      )

      if (accountsRes.ok) {
        const accountsData = await accountsRes.json() as any
        const accounts: any[] = accountsData.data ?? []
        const first = accounts[0]

        if (first) {
          adAccountId   = first.id.replace('act_', '')
          adAccountName = first.name

          const insights = await this.fetchMetaInsights(accessToken, first.id)
          onboardingSummary = {
            platform: 'meta',
            ad_accounts: accounts.map((a) => ({
              id: a.id,
              name: a.name,
              status: a.account_status,
              currency: a.currency,
            })),
            insights_7d: insights,
            fetched_at: new Date().toISOString(),
          }
        }
      }
    } catch (err) {
      this.logger.warn('Meta onboarding summary failed (non-fatal):', err)
    }

    return this.upsertCredential({
      clientId,
      platform: 'META_ADS',
      adAccountId,
      adAccountName,
      accessToken,
      // Meta long-lived tokens don't need a separate refresh token
      tokenScope: 'ads_management,ads_read,business_management,read_insights',
      expiresAt,
      onboardingSummary,
    })
  }

  private async fetchMetaInsights(accessToken: string, adAccountId: string) {
    try {
      const since = new Date()
      since.setDate(since.getDate() - 7)
      const timeRange = JSON.stringify({
        since: since.toISOString().split('T')[0],
        until: new Date().toISOString().split('T')[0],
      })

      const u = new URL(`https://graph.facebook.com/v19.0/${adAccountId}/insights`)
      u.searchParams.set('fields', 'spend,impressions,clicks,ctr,cpc,cpm,reach')
      u.searchParams.set('time_range', timeRange)
      u.searchParams.set('access_token', accessToken)

      const res = await fetch(u.toString())
      if (!res.ok) return null

      const data = await res.json() as any
      return data.data?.[0] ?? null
    } catch {
      return null
    }
  }

  // ─────────────────────────────────────────────────────────
  // TikTok Ads
  // ─────────────────────────────────────────────────────────

  private async handleTikTok(code: string, clientId: string, _redirectUri: string) {
    const res = await fetch(
      'https://business-api.tiktok.com/open_api/v1.3/oauth2/access_token/',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          app_id: this.config.get('TIKTOK_APP_ID', ''),
          secret: this.config.get('TIKTOK_APP_SECRET', ''),
          auth_code: code,
        }),
      },
    )

    if (!res.ok) {
      throw new BadRequestException(`Falha ao obter token TikTok: ${await res.text()}`)
    }

    const data = await res.json() as any
    if (data.code !== 0) {
      throw new BadRequestException(`Erro TikTok OAuth: ${data.message}`)
    }

    const tokenData           = data.data
    const accessToken: string  = tokenData.access_token
    const refreshToken: string = tokenData.refresh_token
    const expiresAt = new Date(Date.now() + tokenData.access_token_expire_in * 1000)
    const advertiserIds: string[] = tokenData.advertiser_ids ?? []

    let adAccountId   = advertiserIds[0] ?? 'pending'
    let adAccountName = 'TikTok Ads Account'
    let onboardingSummary: Record<string, unknown> = { platform: 'tiktok', advertisers: [] }

    try {
      const advertiserInfo = await this.fetchTikTokAdvertisers(accessToken, advertiserIds)
      if (advertiserInfo.advertisers.length > 0) {
        adAccountName = advertiserInfo.advertisers[0].name
      }
      onboardingSummary = {
        platform: 'tiktok',
        ...advertiserInfo,
        fetched_at: new Date().toISOString(),
      }
    } catch (err) {
      this.logger.warn('TikTok onboarding summary failed (non-fatal):', err)
    }

    return this.upsertCredential({
      clientId,
      platform: 'TIKTOK_ADS',
      adAccountId,
      adAccountName,
      accessToken,
      refreshToken,
      tokenScope: 'all',
      expiresAt,
      onboardingSummary,
    })
  }

  private async fetchTikTokAdvertisers(accessToken: string, advertiserIds: string[]) {
    try {
      const u = new URL('https://business-api.tiktok.com/open_api/v1.3/oauth2/advertiser/get/')
      u.searchParams.set('app_id', this.config.get('TIKTOK_APP_ID', ''))
      u.searchParams.set('secret', this.config.get('TIKTOK_APP_SECRET', ''))
      u.searchParams.set('access_token', accessToken)
      u.searchParams.set('advertiser_ids', JSON.stringify(advertiserIds))

      const res = await fetch(u.toString())
      if (!res.ok) return { advertisers: [] }

      const data = await res.json() as any
      if (data.code !== 0) return { advertisers: [] }

      return {
        advertisers: (data.data?.list ?? []).map((a: any) => ({
          id: a.advertiser_id,
          name: a.advertiser_name,
          currency: a.currency,
          timezone: a.timezone,
          status: a.status,
        })),
      }
    } catch {
      return { advertisers: [] }
    }
  }

  // ─────────────────────────────────────────────────────────
  // Persist credential (never expose tokens in return value)
  // ─────────────────────────────────────────────────────────

  private async upsertCredential(params: {
    clientId: string
    platform: string
    adAccountId: string
    adAccountName: string
    accessToken: string
    refreshToken?: string
    tokenScope?: string
    expiresAt?: Date
    onboardingSummary?: Record<string, unknown>
  }) {
    const {
      clientId, platform, adAccountId, adAccountName,
      accessToken, refreshToken, tokenScope, expiresAt, onboardingSummary,
    } = params

    const safeSelect = {
      id: true,
      client_id: true,
      platform: true,
      ad_account_id: true,
      ad_account_name: true,
      token_scope: true,
      status: true,
      expires_at: true,
      last_synced_at: true,
      error_message: true,
      onboarding_summary: true,
      created_at: true,
      updated_at: true,
      // access_token and refresh_token are NEVER returned
    } as const

    return this.prisma.oAuthCredential.upsert({
      where: {
        client_id_platform_ad_account_id: {
          client_id: clientId,
          platform: platform as any,
          ad_account_id: adAccountId,
        },
      },
      update: {
        access_token: this.encryption.encrypt(accessToken),
        refresh_token: refreshToken ? this.encryption.encrypt(refreshToken) : null,
        token_scope: tokenScope,
        expires_at: expiresAt,
        status: 'ACTIVE',
        error_message: null,
        onboarding_summary: (onboardingSummary ?? undefined) as any,
      },
      create: {
        client_id: clientId,
        platform: platform as any,
        ad_account_id: adAccountId,
        ad_account_name: adAccountName,
        access_token: this.encryption.encrypt(accessToken),
        refresh_token: refreshToken ? this.encryption.encrypt(refreshToken) : null,
        token_scope: tokenScope,
        expires_at: expiresAt,
        status: 'ACTIVE',
        onboarding_summary: (onboardingSummary ?? undefined) as any,
      },
      select: safeSelect,
    })
  }

  // ─────────────────────────────────────────────────────────
  // List & Delete
  // ─────────────────────────────────────────────────────────

  async listCredentials(clientId: string) {
    return this.prisma.oAuthCredential.findMany({
      where: { client_id: clientId },
      select: {
        id: true,
        platform: true,
        ad_account_id: true,
        ad_account_name: true,
        token_scope: true,
        status: true,
        expires_at: true,
        last_synced_at: true,
        error_message: true,
        onboarding_summary: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: { created_at: 'asc' },
    })
  }

  async deleteCredential(id: string, clientId: string) {
    const cred = await this.prisma.oAuthCredential.findFirst({
      where: { id, client_id: clientId },
    })
    if (!cred) throw new NotFoundException('Credencial não encontrada')
    await this.prisma.oAuthCredential.delete({ where: { id } })
  }
}
