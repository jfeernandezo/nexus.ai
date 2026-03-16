'use client'

import { Suspense, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { useDashboardStore } from '@/store/dashboard'
import { PlatformCard, type OAuthCredential } from '@/components/integrations/platform-card'
import { toast } from 'sonner'
import { Link2, AlertCircle } from 'lucide-react'

const PLATFORMS = ['google', 'meta', 'tiktok'] as const
type Platform = (typeof PLATFORMS)[number]

const PLATFORM_DB_MAP: Record<Platform, string> = {
  google: 'GOOGLE_ADS',
  meta:   'META_ADS',
  tiktok: 'TIKTOK_ADS',
}

export default function IntegrationsPage() {
  return (
    <Suspense fallback={<div className="h-6 w-32 rounded bg-muted animate-pulse" />}>
      <IntegrationsContent />
    </Suspense>
  )
}

function IntegrationsContent() {
  const { selectedClientId } = useDashboardStore()
  const searchParams = useSearchParams()
  const queryClient  = useQueryClient()

  // Show success toast if returning from OAuth callback
  useEffect(() => {
    const connected = searchParams.get('connected')
    if (connected) {
      const label = { google: 'Google Ads', meta: 'Meta Ads', tiktok: 'TikTok Ads' }[connected]
      if (label) toast.success(`${label} conectado com sucesso!`)
      // Remove the query param from URL without refresh
      window.history.replaceState({}, '', '/integrations')
    }
  }, [searchParams])

  // Fetch all credentials for this client
  const { data: credentials = [], isLoading, error } = useQuery<OAuthCredential[]>({
    queryKey: ['integrations', selectedClientId],
    queryFn: () =>
      apiClient
        .get('/integrations', { params: { client_id: selectedClientId } })
        .then((r) => r.data),
    enabled: !!selectedClientId,
    staleTime: 30_000,
  })

  // Connect — fetches auth URL and redirects
  const connectMutation = useMutation({
    mutationFn: async (platform: Platform) => {
      const res = await apiClient.get(`/integrations/${platform}/connect`, {
        params: { client_id: selectedClientId },
      })
      return res.data.url as string
    },
    onSuccess: (url) => {
      // Brief loading toast then redirect to OAuth provider
      toast.loading('Redirecionando para autorização…', { duration: 2000 })
      setTimeout(() => { window.location.href = url }, 400)
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Não foi possível iniciar a conexão')
    },
  })

  // Disconnect — deletes credential
  const disconnectMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient.delete(`/integrations/${id}`, {
        params: { client_id: selectedClientId },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations', selectedClientId] })
      toast.success('Integração desconectada.')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Falha ao desconectar')
    },
  })

  const getCredential = useCallback(
    (platform: Platform): OAuthCredential | undefined =>
      credentials.find((c) => c.platform === PLATFORM_DB_MAP[platform]),
    [credentials],
  )

  if (!selectedClientId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <AlertCircle className="h-10 w-10 text-muted-foreground" />
        <p className="text-muted-foreground">Selecione um cliente para gerenciar integrações</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Link2 className="h-6 w-6" />
          Integrações
        </h1>
        <p className="text-muted-foreground mt-1">
          Conecte suas contas de anúncios para sincronizar campanhas e métricas automaticamente.
        </p>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Falha ao carregar integrações. Tente recarregar a página.
        </div>
      )}

      {/* Platform cards */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-3">
          {PLATFORMS.map((p) => (
            <div key={p} className="h-52 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-3">
          {PLATFORMS.map((platform) => (
            <PlatformCard
              key={platform}
              platform={platform}
              credential={getCredential(platform)}
              onConnect={() => connectMutation.mutate(platform)}
              onDisconnect={(id) => disconnectMutation.mutate(id)}
              isConnecting={
                connectMutation.isPending && connectMutation.variables === platform
              }
              isDisconnecting={disconnectMutation.isPending}
            />
          ))}
        </div>
      )}

      {/* Info footer */}
      <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground space-y-1">
        <p className="font-medium text-foreground">Como funciona</p>
        <ul className="list-inside list-disc space-y-1">
          <li>Após conectar, o Nexus sincroniza campanhas e métricas automaticamente a cada 6 horas.</li>
          <li>Os tokens de acesso são armazenados criptografados com AES-256-GCM.</li>
          <li>Tokens próximos do vencimento são renovados automaticamente.</li>
          <li>Desconectar não apaga dados históricos já sincronizados.</li>
        </ul>
      </div>
    </div>
  )
}
