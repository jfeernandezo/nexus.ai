import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { PaginationDto } from '@nexus/shared'

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(clientId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20, order = 'desc' } = pagination
    const skip = (page - 1) * limit

    const [data, total] = await Promise.all([
      this.prisma.dimCampaignStructure.findMany({
        where: { client_id: clientId, adset_id: null, ad_id: null },
        orderBy: { first_seen_at: order },
        skip,
        take: limit,
      }),
      this.prisma.dimCampaignStructure.count({
        where: { client_id: clientId, adset_id: null, ad_id: null },
      }),
    ])

    return {
      data,
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    }
  }

  async findOne(id: string, clientId: string) {
    return this.prisma.dimCampaignStructure.findFirstOrThrow({
      where: { id, client_id: clientId },
    })
  }

  async getPerformanceSummary(clientId: string, dateFrom: Date, dateTo: Date) {
    const result = await this.prisma.factPerformance.aggregate({
      where: {
        client_id: clientId,
        date: { gte: dateFrom, lte: dateTo },
      },
      _sum: {
        impressions: true,
        clicks: true,
        spend: true,
        conversions: true,
        conversion_value: true,
      },
    })

    const sum = result._sum
    const spend = Number(sum.spend ?? 0)
    const revenue = Number(sum.conversion_value ?? 0)
    const impressions = Number(sum.impressions ?? 0)
    const clicks = Number(sum.clicks ?? 0)
    const conversions = Number(sum.conversions ?? 0)

    return {
      spend,
      revenue,
      impressions,
      clicks,
      conversions,
      ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
      cpc: clicks > 0 ? spend / clicks : 0,
      cpm: impressions > 0 ? (spend / impressions) * 1000 : 0,
      roas: spend > 0 ? revenue / spend : 0,
      cpa: conversions > 0 ? spend / conversions : 0,
    }
  }
}
