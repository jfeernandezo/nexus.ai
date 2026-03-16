import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcryptjs'
import * as crypto from 'crypto'
import { PrismaService } from '../prisma/prisma.service'
import { RedisService } from '../redis/redis.service'
import { EmailService } from '../email/email.service'
import type {
  RegisterAgencyDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/auth.dto'

const BCRYPT_ROUNDS = 12
const RESET_TTL = 60 * 60 * 2      // 2 horas
const VERIFY_TTL = 60 * 60 * 24    // 24 horas

function redisKey(prefix: 'reset' | 'verify', token: string) {
  return `nexus:auth:${prefix}:${token}`
}

function generateOpaqueToken(): string {
  return crypto.randomBytes(64).toString('hex')
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly email: EmailService,
  ) {}

  // ─── Register Agency ────────────────────────────────────────────
  async registerAgency(dto: RegisterAgencyDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (exists) throw new ConflictException('Email já cadastrado')

    // Gera slug único a partir do nome da agência
    const baseSlug = dto.agencyName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50)

    let slug = baseSlug
    let attempt = 0
    while (await this.prisma.agency.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${++attempt}`
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS)

    // Transação: cria agência + usuário admin
    const { agency, user } = await this.prisma.$transaction(async (tx) => {
      const agency = await tx.agency.create({
        data: {
          name: dto.agencyName,
          slug,
          plan: 'STARTER',
          brand_settings: { primaryColor: '#6366f1', secondaryColor: '#8b5cf6' },
        },
      })
      const user = await tx.user.create({
        data: {
          agency_id: agency.id,
          email: dto.email,
          name: dto.name,
          role: 'AGENCY_ADMIN',
          password_hash: passwordHash,
        },
      })
      return { agency, user }
    })

    // Email de verificação (não bloqueia a resposta)
    const verifyToken = generateOpaqueToken()
    await this.redis.set(redisKey('verify', verifyToken), user.id, VERIFY_TTL)
    this.email.sendVerificationEmail(user.email, user.name, verifyToken).catch(() => {})

    // Retorna tokens para já logar o usuário
    const tokens = await this.issueTokenPair(user)
    const { password_hash, ...safeUser } = user
    return { tokens, user: safeUser, agency: { id: agency.id, name: agency.name, slug: agency.slug } }
  }

  // ─── Login ──────────────────────────────────────────────────────
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (!user) throw new UnauthorizedException('Credenciais inválidas')

    const valid = await bcrypt.compare(dto.password, user.password_hash)
    if (!valid) throw new UnauthorizedException('Credenciais inválidas')

    // Atualiza last_login (fire-and-forget)
    this.prisma.user.update({ where: { id: user.id }, data: { last_login_at: new Date() } }).catch(() => {})

    const tokens = await this.issueTokenPair(user)
    const { password_hash, ...safeUser } = user
    return { tokens, user: safeUser }
  }

  // ─── Refresh ────────────────────────────────────────────────────
  async refreshToken(rawToken: string) {
    // Busca tokens não revogados e não expirados
    const stored = await this.prisma.refreshToken.findMany({
      where: {
        revoked: false,
        expires_at: { gt: new Date() },
      },
      include: { user: true },
    })

    let matched: (typeof stored)[number] | null = null
    for (const t of stored) {
      if (await bcrypt.compare(rawToken, t.token_hash)) {
        matched = t
        break
      }
    }

    if (!matched) throw new UnauthorizedException('Refresh token inválido ou expirado')

    // Rotaciona: revoga o antigo, emite novo par
    await this.prisma.refreshToken.update({ where: { id: matched.id }, data: { revoked: true } })

    const tokens = await this.issueTokenPair(matched.user)
    const { password_hash, ...safeUser } = matched.user
    return { tokens, user: safeUser }
  }

  // ─── Logout ─────────────────────────────────────────────────────
  async logout(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { user_id: userId, revoked: false },
      data: { revoked: true },
    })
  }

  // ─── Forgot Password ────────────────────────────────────────────
  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (!user) return // Não revela se o email existe

    const token = generateOpaqueToken()
    await this.redis.set(redisKey('reset', token), user.id, RESET_TTL)
    await this.email.sendPasswordResetEmail(user.email, user.name, token)
  }

  // ─── Reset Password ─────────────────────────────────────────────
  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const key = redisKey('reset', dto.token)
    const userId = await this.redis.get(key)
    if (!userId) throw new BadRequestException('Token de reset inválido ou expirado')

    const hash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS)
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { password_hash: hash } }),
      this.prisma.refreshToken.updateMany({ where: { user_id: userId }, data: { revoked: true } }),
    ])
    await this.redis.del(key)
  }

  // ─── Verify Email ────────────────────────────────────────────────
  async verifyEmail(token: string): Promise<void> {
    const key = redisKey('verify', token)
    const userId = await this.redis.get(key)
    if (!userId) throw new BadRequestException('Token de verificação inválido ou expirado')

    await this.prisma.user.update({
      where: { id: userId },
      data: { email_verified_at: new Date() } as any, // campo adicionado ao schema
    })
    await this.redis.del(key)
  }

  // ─── Validate (usado pelo LocalStrategy) ────────────────────────
  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) return null
    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return null
    return user
  }

  // ─── Helpers ────────────────────────────────────────────────────
  private async issueTokenPair(user: {
    id: string
    email: string
    role: string
    agency_id: string
    client_id?: string | null
  }) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      agency_id: user.agency_id,
      client_id: user.client_id ?? null,
    }

    const accessToken = await this.jwt.signAsync(payload, {
      expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '8h'),
    })

    // Refresh token opaco: crypto.randomBytes, armazenado hasheado no DB
    const rawRefresh = generateOpaqueToken()
    const refreshHash = await bcrypt.hash(rawRefresh, 10)

    await this.prisma.refreshToken.create({
      data: {
        user_id: user.id,
        token_hash: refreshHash,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })

    return {
      access_token: accessToken,
      refresh_token: rawRefresh,
      expires_in: 8 * 60 * 60, // seconds
    }
  }
}
