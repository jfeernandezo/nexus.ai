import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import type { MetricsQueryDto } from '@nexus/shared'

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async getTimeSeries(query: MetricsQueryDto) {
    const { client_id, date_from, date_to, platforms } = query

    const rows = await this.prisma.factPerformance.findMany({
      where: {
        client_id,
        ...(platforms?.length ? { platform: { in: platforms as any[] } } : {}),
        date: {
          gte: new Date(date_from),
          lte: new Date(date_to),
        },
      },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        platform: true,
        ad_id: true,
        impressions: true,
        clicks: true,
        reach: true,
        spend: true,
        conversion_value: true,
        conversions: true,
        ctr: true,
        cpc: true,
        cpm: true,
        roas: true,
        cpa: true,
        frequency: true,
      },
    })

    return rows.map((row) => ({
      date: row.date,
      platform: row.platform,
      ad_id: row.ad_id,
      impressions: Number(row.impressions),
      clicks: Number(row.clicks),
      reach: Number(row.reach),
      spend: Number(row.spend),
      revenue: Number(row.conversion_value),
      conversions: Number(row.conversions),
      ctr: Number(row.ctr),
      cpc: Number(row.cpc),
      cpm: Number(row.cpm),
      roas: Number(row.roas),
      cpa: Number(row.cpa),
      frequency: Number(row.frequency),
    }))
  }

  async getDashboardSummary(clientId: string, dateFrom: string, dateTo: string) {
    const [current, previous] = await Promise.all([
      this.aggregateMetrics(clientId, new Date(dateFrom), new Date(dateTo)),
      this.aggregateMetrics(
        clientId,
        this.shiftDate(new Date(dateFrom), dateFrom, dateTo),
        this.shiftDate(new Date(dateTo), dateFrom, dateTo),
      ),
    ])

    return this.buildComparison(current, previous)
  }

  private async aggregateMetrics(clientId: string, from: Date, to: Date) {
    const result = await this.prisma.factPerformance.aggregate({
      where: {
        client_id: clientId,
        date: { gte: from, lte: to },
      },
      _sum: {
        impressions: true,
        clicks: true,
        spend: true,
        conversion_value: true,
        conversions: true,
      },
    })

    const spend = Number(result._sum.spend ?? 0)
    const revenue = Number(result._sum.conversion_value ?? 0)
    const impressions = Number(result._sum.impressions ?? 0)
    const clicks = Number(result._sum.clicks ?? 0)
    const conversions = Number(result._sum.conversions ?? 0)

    return {
      spend,
      revenue,
      impressions,
      clicks,
      conversions,
      ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
      roas: spend > 0 ? revenue / spend : 0,
      cpc: clicks > 0 ? spend / clicks : 0,
    }
  }

  private shiftDate(date: Date, from: string, to: string): Date {
    const diff = new Date(to).getTime() - new Date(from).getTime()
    return new Date(date.getTime() - diff)
  }

  private buildComparison(current: Record<string, number>, previous: Record<string, number>) {
    const result: Record<string, { current: number; previous: number; change_pct: number }> = {}
    for (const key of Object.keys(current)) {
      const prev = previous[key] ?? 0
      const curr = current[key] ?? 0
      result[key] = {
        current: curr,
        previous: prev,
        change_pct: prev > 0 ? ((curr - prev) / prev) * 100 : 0,
      }
    }
    return result
  }
}
