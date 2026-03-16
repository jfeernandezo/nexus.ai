'use client'

import { useQuery } from '@tanstack/react-query'
import { TrendingUp, TrendingDown, DollarSign, MousePointerClick, Eye, Target } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCurrency, formatNumber, formatPercent } from '@/lib/formatters'
import { apiClient } from '@/lib/api'
import { useDashboardStore } from '@/store/dashboard'

const metrics = [
  {
    key: 'spend',
    label: 'Investimento',
    icon: DollarSign,
    format: 'currency',
  },
  {
    key: 'impressions',
    label: 'Impressões',
    icon: Eye,
    format: 'number',
  },
  {
    key: 'clicks',
    label: 'Cliques',
    icon: MousePointerClick,
    format: 'number',
  },
  {
    key: 'roas',
    label: 'ROAS',
    icon: Target,
    format: 'ratio',
  },
]

export function DashboardMetrics() {
  const { selectedClientId, dateRange } = useDashboardStore()

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-metrics', selectedClientId, dateRange],
    queryFn: () =>
      apiClient
        .get('/metrics/dashboard', {
          params: {
            client_id: selectedClientId,
            date_from: dateRange.from,
            date_to: dateRange.to,
          },
        })
        .then((r) => r.data),
    enabled: !!selectedClientId,
  })

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map(({ key, label, icon: Icon, format }) => {
        const metric = data?.[key]
        const value = metric?.current ?? 0
        const changePct = metric?.change_pct ?? 0
        const isPositive = changePct >= 0

        const formattedValue =
          format === 'currency'
            ? formatCurrency(value)
            : format === 'percent'
              ? formatPercent(value)
              : format === 'ratio'
                ? `${value.toFixed(2)}x`
                : formatNumber(value)

        return (
          <div key={key} className="rounded-xl border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">{label}</p>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold">{formattedValue}</p>
              <div
                className={cn(
                  'flex items-center gap-1 text-xs font-medium',
                  isPositive ? 'text-green-600' : 'text-red-500',
                )}
              >
                {isPositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {Math.abs(changePct).toFixed(1)}% vs período anterior
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
