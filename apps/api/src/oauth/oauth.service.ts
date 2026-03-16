import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { Platform } from '@nexus/shared'

@Injectable()
export class OAuthService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuthUrl(platform: Platform, clientId: string): Promise<string> {
    const state = Buffer.from(JSON.stringify({ platform, clientId })).toString('base64')

    switch (platform) {
      case Platform.GOOGLE_ADS:
        return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${process.env.GOOGLE_REDIRECT_URI}&response_type=code&scope=https://www.googleapis.com/auth/adwords&state=${state}&access_type=offline&prompt=consent`

      case Platform.META_ADS:
        return `https://www.facebook.com/v19.0/dialog/oauth?client_id=${process.env.META_APP_ID}&redirect_uri=${process.env.META_REDIRECT_URI}&scope=ads_read,ads_management,business_management&state=${state}`

      case Platform.TIKTOK_ADS:
        return `https://ads.tiktok.com/marketing_api/auth?app_id=${process.env.TIKTOK_APP_ID}&redirect_uri=${process.env.TIKTOK_REDIRECT_URI}&state=${state}&scope=advertiser.read`

      default:
        throw new Error(`Unsupported platform: ${platform}`)
    }
  }

  async saveCredentials(params: {
    clientId: string
    platform: Platform
    adAccountId: string
    adAccountName: string
    accessToken: string
    refreshToken?: string
    tokenScope?: string
    expiresAt?: Date
  }) {
    return this.prisma.oAuthCredential.upsert({
      where: {
        client_id_platform_ad_account_id: {
          client_id: params.clientId,
          platform: params.platform as any,
          ad_account_id: params.adAccountId,
        },
      },
      update: {
        access_token: params.accessToken,
        refresh_token: params.refreshToken,
        token_scope: params.tokenScope,
        expires_at: params.expiresAt,
        status: 'ACTIVE',
        error_message: null,
      },
      create: {
        client_id: params.clientId,
        platform: params.platform as any,
        ad_account_id: params.adAccountId,
        ad_account_name: params.adAccountName,
        access_token: params.accessToken,
        refresh_token: params.refreshToken,
        token_scope: params.tokenScope,
        expires_at: params.expiresAt,
        status: 'ACTIVE',
      },
    })
  }

  async getCredentials(clientId: string) {
    return this.prisma.oAuthCredential.findMany({
      where: { client_id: clientId },
      select: {
        id: true,
        platform: true,
        ad_account_id: true,
        ad_account_name: true,
        status: true,
        last_synced_at: true,
        expires_at: true,
      },
    })
  }

  async revokeCredential(id: string, clientId: string) {
    const cred = await this.prisma.oAuthCredential.findFirst({ where: { id, client_id: clientId } })
    if (!cred) throw new NotFoundException('Credencial não encontrada')

    return this.prisma.oAuthCredential.update({
      where: { id },
      data: { status: 'REVOKED', access_token: '', refresh_token: null },
    })
  }
}
