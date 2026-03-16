'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  RefreshCw,
  Unlink,
  Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type PlatformStatus = 'connected' | 'disconnected' | 'expiring' | 'error' | 'revoked'

export interface OAuthCredential {
  id: string
  platform: 'GOOGLE_ADS' | 'META_ADS' | 'TIKTOK_ADS'
  ad_account_id: string
  ad_account_name: string
  status: string
  expires_at?: string | null
  last_synced_at?: string | null
  error_message?: string | null
  onboarding_summary?: Record<string, unknown> | null
}

interface PlatformCardProps {
  platform: 'google' | 'meta' | 'tiktok'
  credential?: OAuthCredential
  onConnect: () => void
  onDisconnect: (id: string) => void
  isConnecting?: boolean
  isDisconnecting?: boolean
}

const PLATFORM_META: Record<
  'google' | 'meta' | 'tiktok',
  { label: string; color: string; logo: string; docs: string }
> = {
  google: {
    label: 'Google Ads',
    color: '#4285F4',
    docs: 'https://developers.google.com/google-ads/api/docs/start',
    logo: `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>`,
  },
  meta: {
    label: 'Meta Ads',
    color: '#1877F2',
    docs: 'https://developers.facebook.com/docs/marketing-api/get-started',
    logo: `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>`,
  },
  tiktok: {
    label: 'TikTok Ads',
    color: '#000000',
    docs: 'https://business-api.tiktok.com/portal/docs',
    logo: `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.32 6.32 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V9.19a8.16 8.16 0 0 0 4.77 1.52V7.27a4.85 4.85 0 0 1-1-.58z"/>
      </svg>`,
  },
}

function computeStatus(credential?: OAuthCredential): PlatformStatus {
  if (!credential) return 'disconnected'
  if (credential.status === 'REVOKED') return 'revoked'
  if (credential.status === 'ERROR') return 'error'
  if (credential.status === 'EXPIRED') return 'error'
  if (credential.expires_at) {
    const sevenDays = Date.now() + 7 * 24 * 60 * 60 * 1000
    if (new Date(credential.expires_at).getTime() < sevenDays) return 'expiring'
  }
  return 'connected'
}

const STATUS_STYLES: Record<PlatformStatus, { badge: string; label: string; dot: string }> = {
  connected:    { badge: 'bg-green-100 text-green-800 border-green-200',   label: 'Conectado',        dot: 'bg-green-500' },
  disconnected: { badge: 'bg-gray-100 text-gray-600 border-gray-200',     label: 'Desconectado',     dot: 'bg-gray-400' },
  expiring:     { badge: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Token expirando', dot: 'bg-yellow-500' },
  error:        { badge: 'bg-red-100 text-red-800 border-red-200',        label: 'Erro',             dot: 'bg-red-500' },
  revoked:      { badge: 'bg-gray-100 text-gray-500 border-gray-200',     label: 'Revogado',         dot: 'bg-gray-400' },
}

export function PlatformCard({
  platform,
  credential,
  onConnect,
  onDisconnect,
  isConnecting = false,
  isDisconnecting = false,
}: PlatformCardProps) {
  const [expanded, setExpanded] = useState(false)
  const meta = PLATFORM_META[platform]
  const status = computeStatus(credential)
  const statusStyle = STATUS_STYLES[status]
  const summary = credential?.onboarding_summary

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Platform logo */}
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl p-2"
              style={{ backgroundColor: `${meta.color}15` }}
            >
              <div
                className="h-7 w-7"
                style={{ color: meta.color }}
                dangerouslySetInnerHTML={{ __html: meta.logo }}
              />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-base">{meta.label}</h3>
                <a
                  href={meta.docs}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              {credential && (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {credential.ad_account_name}
                  {credential.ad_account_id !== 'pending' && (
                    <span className="ml-1 text-xs opacity-60">({credential.ad_account_id})</span>
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Status badge */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={cn('h-2 w-2 rounded-full', statusStyle.dot)} />
            <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full border', statusStyle.badge)}>
              {statusStyle.label}
            </span>
          </div>
        </div>

        {/* Error message */}
        {credential?.error_message && (
          <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-100">
            {credential.error_message}
          </p>
        )}

        {/* Last synced */}
        {credential?.last_synced_at && (
          <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1">
            <RefreshCw className="h-3 w-3" />
            Última sync: {new Date(credential.last_synced_at).toLocaleDateString('pt-BR', {
              day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
            })}
          </p>
        )}

        {/* Action buttons */}
        <div className="mt-4 flex items-center gap-2">
          {status === 'disconnected' || status === 'revoked' ? (
            <Button
              onClick={onConnect}
              disabled={isConnecting}
              className="flex-1"
              style={{ backgroundColor: meta.color }}
            >
              {isConnecting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Zap className="mr-2 h-4 w-4" />
              )}
              Conectar {meta.label}
            </Button>
          ) : (
            <>
              {status === 'expiring' && (
                <Button onClick={onConnect} variant="outline" size="sm" className="text-yellow-700 border-yellow-300">
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Renovar token
                </Button>
              )}

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50">
                    {isDisconnecting ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Unlink className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    Desconectar
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Desconectar {meta.label}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Isso revogará o acesso do Nexus à conta <strong>{credential?.ad_account_name}</strong>.
                      Os dados já sincronizados não serão apagados, mas novas sincronizações serão
                      interrompidas até que você conecte novamente.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => credential && onDisconnect(credential.id)}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Desconectar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* Expand onboarding summary */}
              {summary && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpanded(!expanded)}
                  className="ml-auto text-muted-foreground"
                >
                  Dados da conta
                  {expanded ? (
                    <ChevronUp className="ml-1.5 h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                  )}
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Onboarding summary (expandable) */}
      {expanded && summary && (
        <div className="border-t bg-muted/30 px-6 py-4">
          <OnboardingSummary platform={platform} summary={summary} />
        </div>
      )}
    </Card>
  )
}

function OnboardingSummary({
  platform,
  summary,
}: {
  platform: 'google' | 'meta' | 'tiktok'
  summary: Record<string, unknown>
}) {
  if (platform === 'google') {
    const campaigns = (summary.top_campaigns as any[]) ?? []
    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Top campanhas — últimos 7 dias
        </p>
        {campaigns.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma campanha ativa encontrada</p>
        ) : (
          <div className="space-y-1.5">
            {campaigns.map((c: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-md bg-background px-3 py-2 text-sm border">
                <span className="font-medium truncate max-w-[60%]">{c.name}</span>
                <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                  <span>R${c.spend_7d}</span>
                  <span>{c.clicks} cliques</span>
                  <span>{c.ctr}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        {summary.account_name && (
          <p className="text-xs text-muted-foreground">Conta: {summary.account_name as string}</p>
        )}
      </div>
    )
  }

  if (platform === 'meta') {
    const insights = summary.insights_7d as any
    const accounts = (summary.ad_accounts as any[]) ?? []
    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Resumo — últimos 7 dias
        </p>
        {insights ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Gasto', value: `R$${Number(insights.spend ?? 0).toFixed(2)}` },
              { label: 'Impressões', value: Number(insights.impressions ?? 0).toLocaleString('pt-BR') },
              { label: 'Cliques', value: Number(insights.clicks ?? 0).toLocaleString('pt-BR') },
              { label: 'CTR', value: `${Number(insights.ctr ?? 0).toFixed(2)}%` },
            ].map((m) => (
              <div key={m.label} className="rounded-md bg-background border px-3 py-2 text-center">
                <p className="text-xs text-muted-foreground">{m.label}</p>
                <p className="text-sm font-semibold">{m.value}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Insights não disponíveis</p>
        )}
        {accounts.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {accounts.length} conta{accounts.length !== 1 ? 's' : ''} encontrada{accounts.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>
    )
  }

  // TikTok
  const advertisers = (summary.advertisers as any[]) ?? []
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Anunciantes encontrados
      </p>
      {advertisers.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum anunciante encontrado</p>
      ) : (
        <div className="space-y-1.5">
          {advertisers.map((a: any) => (
            <div key={a.id} className="flex items-center justify-between rounded-md bg-background border px-3 py-2 text-sm">
              <span className="font-medium">{a.name}</span>
              <span className="text-xs text-muted-foreground">{a.currency} · {a.timezone}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
