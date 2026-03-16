import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import type { CreateReportDto, PaginationDto } from '@nexus/shared'

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(clientId: string, userId: string, dto: CreateReportDto) {
    return this.prisma.report.create({
      data: {
        client_id: clientId,
        user_id: userId,
        title: dto.title,
        type: dto.type as any,
        date_from: new Date(dto.date_from),
        date_to: new Date(dto.date_to),
        config: dto.config ?? {},
        status: 'PENDING',
      },
    })
  }

  async findAll(clientId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20, order = 'desc' } = pagination
    const skip = (page - 1) * limit

    const [data, total] = await Promise.all([
      this.prisma.report.findMany({
        where: { client_id: clientId },
        orderBy: { created_at: order },
        skip,
        take: limit,
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.report.count({ where: { client_id: clientId } }),
    ])

    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } }
  }

  async findOne(id: string, clientId: string) {
    const report = await this.prisma.report.findFirst({
      where: { id, client_id: clientId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        ai_insights: { orderBy: { created_at: 'desc' }, take: 5 },
      },
    })
    if (!report) throw new NotFoundException('Relatório não encontrado')
    return report
  }

  async delete(id: string, clientId: string) {
    await this.findOne(id, clientId)
    return this.prisma.report.delete({ where: { id } })
  }
}
