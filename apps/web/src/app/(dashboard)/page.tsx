import { Suspense } from 'react'
import { DashboardMetrics } from '@/components/dashboard/dashboard-metrics'
import { PerformanceChart } from '@/components/dashboard/performance-chart'
import { CampaignsTable } from '@/components/dashboard/campaigns-table'
import { AiInsightsCard } from '@/components/dashboard/ai-insights-card'
import { DateRangePicker } from '@/components/ui/date-range-picker'

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Visão geral do desempenho das campanhas
          </p>
        </div>
        <DateRangePicker />
      </div>

      <Suspense fallback={<MetricsSkeleton />}>
        <DashboardMetrics />
      </Suspense>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Suspense fallback={<ChartSkeleton />}>
            <PerformanceChart />
          </Suspense>
        </div>
        <div>
          <Suspense fallback={<InsightsSkeleton />}>
            <AiInsightsCard />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <CampaignsTable />
      </Suspense>
    </div>
  )
}

function MetricsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-28 rounded-xl bg-muted animate-pulse" />
      ))}
    </div>
  )
}

function ChartSkeleton() {
  return <div className="h-80 rounded-xl bg-muted animate-pulse" />
}

function InsightsSkeleton() {
  return <div className="h-80 rounded-xl bg-muted animate-pulse" />
}

function TableSkeleton() {
  return <div className="h-64 rounded-xl bg-muted animate-pulse" />
}
