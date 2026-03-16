import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import type { CreateAgencyDto, UpdateAgencyDto } from '@nexus/shared'

@Injectable()
export class AgenciesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAgencyDto) {
    const existing = await this.prisma.agency.findUnique({ where: { slug: dto.slug } })
    if (existing) throw new ConflictException(`Slug '${dto.slug}' já está em uso`)

    return this.prisma.agency.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        plan: (dto.plan as any) ?? 'STARTER',
        white_label_domain: dto.white_label_domain,
        brand_settings: { primaryColor: '#6366f1', secondaryColor: '#8b5cf6' },
      },
    })
  }

  async findOne(id: string) {
    const agency = await this.prisma.agency.findUnique({ where: { id } })
    if (!agency) throw new NotFoundException('Agência não encontrada')
    return agency
  }

  async update(id: string, dto: UpdateAgencyDto) {
    await this.findOne(id)
    return this.prisma.agency.update({ where: { id }, data: dto as any })
  }
}
