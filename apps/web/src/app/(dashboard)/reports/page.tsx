'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { useDashboardStore } from '@/store/dashboard'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, FileText, Download } from 'lucide-react'
import { formatDate } from '@/lib/formatters'
import type { ReportStatus, ReportType } from '@nexus/shared'

const statusVariant: Record<ReportStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  PENDING: 'secondary',
  GENERATING: 'outline',
  READY: 'default',
  FAILED: 'destructive',
}

const statusLabel: Record<ReportStatus, string> = {
  PENDING: 'Pendente',
  GENERATING: 'Gerando...',
  READY: 'Pronto',
  FAILED: 'Falhou',
}

export default function ReportsPage() {
  const { selectedClientId } = useDashboardStore()

  const { data, isLoading } = useQuery({
    queryKey: ['reports', selectedClientId],
    queryFn: () =>
      apiClient.get(`/clients/${selectedClientId}/reports`).then((r) => r.data),
    enabled: !!selectedClientId,
  })

  const reports = data?.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Relatórios</h1>
          <p className="text-muted-foreground">{data?.meta?.total ?? 0} relatórios</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Novo Relatório
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Nenhum relatório ainda</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Crie seu primeiro relatório para começar
          </p>
          <Button className="mt-4">
            <Plus className="mr-2 h-4 w-4" />
            Criar Relatório
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report: any) => (
            <div
              key={report.id}
              className="flex items-center justify-between rounded-lg border p-4 hover:bg-muted/30 transition-colors"
            >
              <div className="space-y-1">
                <p className="font-medium">{report.title}</p>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>{report.type}</span>
                  <span>·</span>
                  <span>
                    {formatDate(report.date_from)} — {formatDate(report.date_to)}
                  </span>
                  <span>·</span>
                  <span>por {report.user?.name}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={statusVariant[report.status as ReportStatus]}>
                  {statusLabel[report.status as ReportStatus]}
                </Badge>
                {report.status === 'READY' && report.pdf_url && (
                  <Button variant="ghost" size="sm" asChild>
                    <a href={report.pdf_url} target="_blank" rel="noopener noreferrer">
                      <Download className="h-4 w-4" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
