import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import type { MetricsQueryDto } from '@nexus/shared'

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async getTimeSeries(query: MetricsQueryDto) {
    const { client_id, date_from, date_to, platforms, campaign_ids } = query

    const rows = await this.prisma.factMetricDaily.findMany({
      where: {
        campaign: {
          client_id,
          ...(platforms?.length ? { platform: { in: platforms as any[] } } : {}),
          ...(campaign_ids?.length ? { campaign_id: { in: campaign_ids } } : {}),
        },
        date: {
          gte: new Date(date_from),
          lte: new Date(date_to),
        },
      },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        impressions: true,
        clicks: true,
        spend_cents: true,
        revenue_cents: true,
        conversions: true,
        ctr: true,
        cpc_cents: true,
        cpm_cents: true,
        roas: true,
        campaign: {
          select: { platform: true, campaign_name: true },
        },
      },
    })

    return rows.map((row) => ({
      date: row.date,
      platform: row.campaign.platform,
      campaign_name: row.campaign.campaign_name,
      impressions: Number(row.impressions),
      clicks: Number(row.clicks),
      spend: Number(row.spend_cents) / 100,
      revenue: Number(row.revenue_cents) / 100,
      conversions: row.conversions,
      ctr: Number(row.ctr),
      cpc: Number(row.cpc_cents) / 100,
      cpm: Number(row.cpm_cents) / 100,
      roas: Number(row.roas),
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
    const result = await this.prisma.factMetricDaily.aggregate({
      where: {
        campaign: { client_id: clientId },
        date: { gte: from, lte: to },
      },
      _sum: {
        impressions: true,
        clicks: true,
        spend_cents: true,
        revenue_cents: true,
        conversions: true,
      },
    })

    const spend = Number(result._sum.spend_cents ?? 0) / 100
    const revenue = Number(result._sum.revenue_cents ?? 0) / 100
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
