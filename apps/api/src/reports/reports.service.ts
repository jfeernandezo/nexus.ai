import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import type { PaginationDto } from '@nexus/shared'
import { ReportType } from '@nexus/db'

export interface CreateReportDto {
  type: ReportType
  period_start: string // ISO date
  period_end: string   // ISO date
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(clientId: string, userId: string, dto: CreateReportDto) {
    return this.prisma.report.create({
      data: {
        client_id: clientId,
        generated_by: userId,
        type: dto.type,
        period_start: new Date(dto.period_start),
        period_end: new Date(dto.period_end),
      },
      include: {
        generator: { select: { id: true, name: true, email: true } },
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
        include: { generator: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.report.count({ where: { client_id: clientId } }),
    ])

    return { data, meta: { total, page, limit, pages: Math.ceil(total / limit) } }
  }

  async findOne(id: string, clientId: string) {
    const report = await this.prisma.report.findFirst({
      where: { id, client_id: clientId },
      include: {
        generator: { select: { id: true, name: true, email: true } },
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
