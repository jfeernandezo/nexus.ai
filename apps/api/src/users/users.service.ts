import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import * as crypto from 'crypto'
import { PrismaService } from '../prisma/prisma.service'
import { RedisService } from '../redis/redis.service'
import { EmailService } from '../email/email.service'
import type { InviteUserDto } from '../auth/dto/auth.dto'

const INVITE_TTL = 60 * 60 * 2 // 2 horas

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly email: EmailService,
  ) {}

  async findAll(agencyId: string) {
    return this.prisma.user.findMany({
      where: { agency_id: agencyId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        agency_id: true,
        client_id: true,
        avatar_url: true,
        last_login_at: true,
        created_at: true,
      },
      orderBy: { created_at: 'desc' },
    })
  }

  async findOne(id: string, agencyId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, agency_id: agencyId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        agency_id: true,
        client_id: true,
        avatar_url: true,
        last_login_at: true,
        created_at: true,
      },
    })
    if (!user) throw new NotFoundException('Usuário não encontrado')
    return user
  }

  async invite(agencyId: string, inviterId: string, dto: InviteUserDto) {
    // Verifica se já existe
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (existing) throw new ConflictException('Email já cadastrado')

    // Busca dados do inviter e agência
    const [inviter, agency] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: inviterId } }),
      this.prisma.agency.findUniqueOrThrow({ where: { id: agencyId } }),
    ])

    // Armazena convite no Redis com TTL de 2h
    const token = crypto.randomBytes(64).toString('hex')
    await this.redis.set(
      `nexus:invite:${token}`,
      JSON.stringify({ email: dto.email, agencyId, role: dto.role ?? 'AGENCY_MEMBER' }),
      INVITE_TTL,
    )

    // Envia email (não bloqueia)
    await this.email.sendInviteEmail(dto.email, inviter.name, agency.name, token)

    return { message: `Convite enviado para ${dto.email}` }
  }

  async acceptInvite(token: string, name: string, password: string) {
    const raw = await this.redis.get(`nexus:invite:${token}`)
    if (!raw) throw new NotFoundException('Convite inválido ou expirado')

    const { email, agencyId, role } = JSON.parse(raw) as {
      email: string
      agencyId: string
      role: string
    }

    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) throw new ConflictException('Email já cadastrado')

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await this.prisma.user.create({
      data: {
        agency_id: agencyId,
        email,
        name,
        role: role as any,
        password_hash: passwordHash,
        email_verified_at: new Date(), // convite implica verificação
      } as any,
    })

    await this.redis.del(`nexus:invite:${token}`)

    const { password_hash, ...safeUser } = user
    return safeUser
  }

  async update(id: string, agencyId: string, requesterId: string, data: { role?: string; status?: string; name?: string; avatar_url?: string }) {
    const user = await this.findOne(id, agencyId)

    // Impede usuário de se auto-rebaixar
    if (id === requesterId && data.role && data.role !== user.role) {
      throw new ForbiddenException('Você não pode alterar sua própria role')
    }

    return this.prisma.user.update({
      where: { id },
      data: data as any,
      select: {
        id: true, email: true, name: true, role: true,
        agency_id: true, client_id: true, avatar_url: true,
      },
    })
  }

  async deactivate(id: string, agencyId: string, requesterId: string) {
    if (id === requesterId) throw new ForbiddenException('Você não pode desativar sua própria conta')
    await this.findOne(id, agencyId)

    // Revoga todos os refresh tokens do usuário
    await this.prisma.refreshToken.updateMany({
      where: { user_id: id },
      data: { revoked: true },
    })

    return this.prisma.user.update({
      where: { id },
      data: { role: 'CLIENT_VIEWER' as any }, // rebaixa mas não deleta
      select: { id: true, email: true, name: true },
    })
  }
}
