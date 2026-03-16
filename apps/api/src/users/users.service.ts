import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import * as bcrypt from 'bcryptjs'
import type { RegisterDto } from '@nexus/shared'

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(agencyId: string, dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (existing) throw new ConflictException('Email já cadastrado')

    const password_hash = await bcrypt.hash(dto.password, 12)
    const { password: _, ...data } = dto as any

    return this.prisma.user.create({
      data: {
        ...data,
        agency_id: agencyId,
        password_hash,
        role: 'AGENCY_MEMBER',
      },
      select: {
        id: true, email: true, name: true, role: true,
        agency_id: true, client_id: true, created_at: true,
      },
    })
  }

  async findAll(agencyId: string) {
    return this.prisma.user.findMany({
      where: { agency_id: agencyId },
      select: {
        id: true, email: true, name: true, role: true,
        agency_id: true, client_id: true, last_login_at: true, created_at: true,
      },
    })
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, name: true, role: true,
        agency_id: true, client_id: true, avatar_url: true,
        last_login_at: true, created_at: true,
      },
    })
    if (!user) throw new NotFoundException('Usuário não encontrado')
    return user
  }
}
