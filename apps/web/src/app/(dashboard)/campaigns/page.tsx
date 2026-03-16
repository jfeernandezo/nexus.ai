'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { useDashboardStore } from '@/store/dashboard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search, RefreshCw } from 'lucide-react'
import { PLATFORM_LABELS } from '@nexus/shared'
import { formatCurrency, formatNumber } from '@/lib/formatters'

export default function CampaignsPage() {
  const { selectedClientId } = useDashboardStore()
  const [search, setSearch] = useState('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['campaigns', selectedClientId],
    queryFn: () =>
      apiClient
        .get(`/clients/${selectedClientId}/campaigns`)
        .then((r) => r.data),
    enabled: !!selectedClientId,
  })

  const campaigns = data?.data ?? []
  const filtered = campaigns.filter((c: any) =>
    c.campaign_name.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Campanhas</h1>
          <p className="text-muted-foreground">
            {data?.meta?.total ?? 0} campanhas ativas
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Sincronizar
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Buscar campanhas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Campanha</th>
                <th className="px-4 py-3 text-left font-medium">Plataforma</th>
                <th className="px-4 py-3 text-left font-medium">Objetivo</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((campaign: any) => (
                <tr key={campaign.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{campaign.campaign_name}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">
                      {PLATFORM_LABELS[campaign.platform] ?? campaign.platform}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {campaign.campaign_obj}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={campaign.status === 'ACTIVE' ? 'default' : 'secondary'}
                    >
                      {campaign.status}
                    </Badge>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                    Nenhuma campanha encontrada
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
