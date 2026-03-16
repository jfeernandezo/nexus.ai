import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../prisma/prisma.service'
import type { JwtPayload, AuthTokens } from '@nexus/shared'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) return null

    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return null

    return user
  }

  async login(user: { id: string; email: string; role: string; agency_id: string; client_id: string | null }) {
    const tokens = await this.generateTokens(user)

    // Persist refresh token hash
    const tokenHash = await bcrypt.hash(tokens.refresh_token, 10)
    await this.prisma.refreshToken.create({
      data: {
        user_id: user.id,
        token_hash: tokenHash,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    })

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { last_login_at: new Date() },
    })

    const { password_hash, ...userWithoutPassword } = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
    })

    return { tokens, user: userWithoutPassword }
  }

  async refreshTokens(refreshToken: string) {
    try {
      const payload = this.jwt.verify<JwtPayload>(refreshToken, {
        secret: this.config.get('JWT_SECRET'),
      })

      // Check token exists and is not revoked
      const storedTokens = await this.prisma.refreshToken.findMany({
        where: { user_id: payload.sub, revoked: false },
      })

      const validToken = await Promise.any(
        storedTokens.map(async (t) => {
          const match = await bcrypt.compare(refreshToken, t.token_hash)
          if (!match) throw new Error('No match')
          return t
        }),
      ).catch(() => null)

      if (!validToken) throw new UnauthorizedException('Invalid refresh token')

      // Revoke old token
      await this.prisma.refreshToken.update({
        where: { id: validToken.id },
        data: { revoked: true },
      })

      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: payload.sub } })
      return this.login(user)
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token')
    }
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { user_id: userId, revoked: false },
      data: { revoked: true },
    })
  }

  private async generateTokens(user: {
    id: string
    email: string
    role: string
    agency_id: string
    client_id?: string | null
  }): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role as any,
      agency_id: user.agency_id,
      client_id: user.client_id,
    }

    const [access_token, refresh_token] = await Promise.all([
      this.jwt.signAsync(payload, {
        expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
      }),
      this.jwt.signAsync(payload, {
        expiresIn: '30d',
      }),
    ])

    return {
      access_token,
      refresh_token,
      expires_in: 15 * 60, // seconds
    }
  }
}
