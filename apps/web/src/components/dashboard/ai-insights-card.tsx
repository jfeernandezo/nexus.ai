'use client'

import { useQuery } from '@tanstack/react-query'
import { Bot, Sparkles } from 'lucide-react'
import { apiClient } from '@/lib/api'
import { useDashboardStore } from '@/store/dashboard'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export function AiInsightsCard() {
  const { selectedClientId } = useDashboardStore()

  const { data, isLoading } = useQuery({
    queryKey: ['ai-insights', selectedClientId],
    queryFn: () =>
      apiClient
        .get('/ai/insights', { params: { client_id: selectedClientId, limit: 3 } })
        .then((r) => r.data),
    enabled: !!selectedClientId,
  })

  const insights = Array.isArray(data) ? data : []

  return (
    <div className="rounded-xl border bg-card p-5 space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">IA Insights</h3>
        </div>
        <Button variant="outline" size="sm">
          <Sparkles className="mr-1.5 h-3 w-3" />
          Gerar
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : insights.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Bot className="mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Nenhum insight ainda. Clique em &quot;Gerar&quot; para criar análises com IA.
          </p>
        </div>
      ) : (
        <div className="space-y-3 overflow-y-auto">
          {insights.map((insight: any) => (
            <div key={insight.id} className="rounded-lg bg-muted/50 p-3 space-y-1">
              <p className="text-xs text-muted-foreground">
                {format(new Date(insight.created_at), "dd 'de' MMM, HH:mm", { locale: ptBR })}
                {' · '}
                {insight.model}
              </p>
              <p className="text-sm line-clamp-4 whitespace-pre-line">{insight.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
