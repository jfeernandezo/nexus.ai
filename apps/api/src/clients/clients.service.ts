import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import type { CreateClientDto, UpdateClientDto, PaginationDto } from '@nexus/shared'

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(agencyId: string, dto: CreateClientDto) {
    return this.prisma.client.create({
      data: {
        agency_id: agencyId,
        name: dto.name,
        logo_url: dto.logo_url,
        industry: dto.industry,
        settings: dto.settings ?? {
          timezone: 'America/Sao_Paulo',
          currency: 'BRL',
          fiscal_year_start: 1,
        },
      },
    })
  }

  async findAll(agencyId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20, order = 'desc' } = pagination
    const skip = (page - 1) * limit

    const [data, total] = await Promise.all([
      this.prisma.client.findMany({
        where: { agency_id: agencyId, status: 'ACTIVE' },
        orderBy: { created_at: order },
        skip,
        take: limit,
      }),
      this.prisma.client.count({ where: { agency_id: agencyId, status: 'ACTIVE' } }),
    ])

    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } }
  }

  async findOne(id: string, agencyId: string) {
    const client = await this.prisma.client.findFirst({
      where: { id, agency_id: agencyId },
      include: { oauth_credentials: true },
    })
    if (!client) throw new NotFoundException('Cliente não encontrado')
    return client
  }

  async update(id: string, agencyId: string, dto: UpdateClientDto) {
    await this.findOne(id, agencyId)
    return this.prisma.client.update({ where: { id }, data: dto as any })
  }

  async remove(id: string, agencyId: string) {
    await this.findOne(id, agencyId)
    return this.prisma.client.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    })
  }
}
