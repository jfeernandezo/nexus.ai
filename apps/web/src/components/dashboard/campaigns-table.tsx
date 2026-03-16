'use client'

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { useDashboardStore } from '@/store/dashboard'
import { Badge } from '@/components/ui/badge'
import { PLATFORM_LABELS } from '@nexus/shared'

export function CampaignsTable() {
  const { selectedClientId, dateRange } = useDashboardStore()

  const { data, isLoading } = useQuery({
    queryKey: ['campaigns-summary', selectedClientId, dateRange],
    queryFn: () =>
      apiClient
        .get(`/clients/${selectedClientId}/campaigns`, { params: { limit: 10 } })
        .then((r) => r.data),
    enabled: !!selectedClientId,
  })

  const campaigns = data?.data ?? []

  return (
    <div className="rounded-xl border bg-card">
      <div className="border-b px-5 py-4">
        <h3 className="font-semibold">Top Campanhas</h3>
        <p className="text-sm text-muted-foreground">Desempenho no período selecionado</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="px-5 py-3 text-left font-medium text-muted-foreground">Campanha</th>
              <th className="px-5 py-3 text-left font-medium text-muted-foreground">Plataforma</th>
              <th className="px-5 py-3 text-left font-medium text-muted-foreground">Objetivo</th>
              <th className="px-5 py-3 text-left font-medium text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={4} className="px-5 py-3">
                      <div className="h-5 rounded bg-muted animate-pulse" />
                    </td>
                  </tr>
                ))
              : campaigns.map((campaign: any) => (
                  <tr key={campaign.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-5 py-3 font-medium">{campaign.campaign_name}</td>
                    <td className="px-5 py-3">
                      <Badge variant="outline">
                        {PLATFORM_LABELS[campaign.platform] ?? campaign.platform}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{campaign.campaign_obj}</td>
                    <td className="px-5 py-3">
                      <Badge variant={campaign.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {campaign.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
            {!isLoading && campaigns.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">
                  Nenhuma campanha encontrada
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
