'use client'

import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { apiClient } from '@/lib/api'
import { useDashboardStore } from '@/store/dashboard'
import { formatCurrency } from '@/lib/formatters'

export function PerformanceChart() {
  const { selectedClientId, dateRange } = useDashboardStore()

  const { data, isLoading } = useQuery({
    queryKey: ['metrics-timeseries', selectedClientId, dateRange],
    queryFn: () =>
      apiClient
        .get('/metrics/timeseries', {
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
    return <div className="h-80 rounded-xl bg-muted animate-pulse" />
  }

  const chartData = (data ?? []).reduce((acc: any[], row: any) => {
    const dateStr = format(new Date(row.date), 'dd/MM', { locale: ptBR })
    const existing = acc.find((d) => d.date === dateStr)
    if (existing) {
      existing.spend = (existing.spend ?? 0) + row.spend
      existing.revenue = (existing.revenue ?? 0) + row.revenue
    } else {
      acc.push({ date: dateStr, spend: row.spend, revenue: row.revenue })
    }
    return acc
  }, [])

  return (
    <div className="rounded-xl border bg-card p-5 space-y-4">
      <div>
        <h3 className="font-semibold">Performance ao longo do tempo</h3>
        <p className="text-sm text-muted-foreground">Investimento vs Receita</p>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value: number, name: string) => [
              formatCurrency(value),
              name === 'spend' ? 'Investimento' : 'Receita',
            ]}
          />
          <Legend formatter={(v) => (v === 'spend' ? 'Investimento' : 'Receita')} />
          <Area type="monotone" dataKey="spend" stroke="#6366f1" fill="url(#spendGrad)" strokeWidth={2} />
          <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="url(#revenueGrad)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
