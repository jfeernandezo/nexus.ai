import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service'
import { EncryptionService } from './encryption.service'

@Injectable()
export class TokenRefreshService {
  private readonly logger = new Logger(TokenRefreshService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Returns a valid (decrypted) access token for the credential.
   * Automatically refreshes if expires_at < now + 1h, or always for TikTok (24h tokens).
   */
  async refreshIfNeeded(credentialId: string): Promise<string> {
    const cred = await this.prisma.oAuthCredential.findUniqueOrThrow({
      where: { id: credentialId },
    })

    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000)
    const needsRefresh =
      cred.platform === 'TIKTOK_ADS' ||
      !cred.expires_at ||
      cred.expires_at <= oneHourFromNow

    if (!needsRefresh) {
      return this.encryption.decrypt(cred.access_token)
    }

    if (!cred.refresh_token) {
      this.logger.warn(`Credential ${credentialId} needs refresh but has no refresh_token — using existing token`)
      return this.encryption.decrypt(cred.access_token)
    }

    this.logger.log(`Refreshing token for credential ${credentialId} (${cred.platform})`)
    const decryptedRefresh = this.encryption.decrypt(cred.refresh_token)

    let newAccessToken: string
    let newRefreshToken: string | undefined
    let newExpiresAt: Date | undefined

    switch (cred.platform) {
      case 'GOOGLE_ADS': {
        const result = await this.refreshGoogleToken(decryptedRefresh)
        newAccessToken = result.accessToken
        newExpiresAt = result.expiresAt
        break
      }
      case 'META_ADS': {
        const result = await this.refreshMetaToken(decryptedRefresh)
        newAccessToken = result.accessToken
        newExpiresAt = result.expiresAt
        break
      }
      case 'TIKTOK_ADS': {
        const result = await this.refreshTikTokToken(decryptedRefresh)
        newAccessToken = result.accessToken
        newRefreshToken = result.refreshToken
        newExpiresAt = result.expiresAt
        break
      }
      default:
        throw new Error(`Unsupported platform for token refresh: ${cred.platform}`)
    }

    await this.prisma.oAuthCredential.update({
      where: { id: credentialId },
      data: {
        access_token: this.encryption.encrypt(newAccessToken),
        ...(newRefreshToken ? { refresh_token: this.encryption.encrypt(newRefreshToken) } : {}),
        expires_at: newExpiresAt,
        status: 'ACTIVE',
        error_message: null,
      },
    })

    this.logger.log(`Token refreshed for credential ${credentialId}`)
    return newAccessToken
  }

  private async refreshGoogleToken(
    refreshToken: string,
  ): Promise<{ accessToken: string; expiresAt: Date }> {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.config.get('GOOGLE_CLIENT_ID', ''),
        client_secret: this.config.get('GOOGLE_CLIENT_SECRET', ''),
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }).toString(),
    })
    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Google token refresh failed: ${err}`)
    }
    const data = await res.json() as any
    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    }
  }

  private async refreshMetaToken(
    longLivedToken: string,
  ): Promise<{ accessToken: string; expiresAt: Date }> {
    // Meta long-lived tokens can be re-extended before expiry
    const url = new URL('https://graph.facebook.com/v19.0/oauth/access_token')
    url.searchParams.set('grant_type', 'fb_exchange_token')
    url.searchParams.set('client_id', this.config.get('META_APP_ID', ''))
    url.searchParams.set('client_secret', this.config.get('META_APP_SECRET', ''))
    url.searchParams.set('fb_exchange_token', longLivedToken)

    const res = await fetch(url.toString())
    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Meta token refresh failed: ${err}`)
    }
    const data = await res.json() as any
    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + (data.expires_in ?? 5_184_000) * 1000), // ~60d
    }
  }

  private async refreshTikTokToken(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date }> {
    const res = await fetch('https://business-api.tiktok.com/open_api/v1.3/oauth2/refresh_token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: this.config.get('TIKTOK_APP_ID', ''),
        secret: this.config.get('TIKTOK_APP_SECRET', ''),
        refresh_token: refreshToken,
      }),
    })
    if (!res.ok) {
      const err = await res.text()
      throw new Error(`TikTok token refresh failed: ${err}`)
    }
    const data = await res.json() as any
    if (data.code !== 0) {
      throw new Error(`TikTok token refresh error: ${data.message}`)
    }
    return {
      accessToken: data.data.access_token,
      refreshToken: data.data.refresh_token,
      expiresAt: new Date(Date.now() + data.data.access_token_expire_in * 1000),
    }
  }
}
