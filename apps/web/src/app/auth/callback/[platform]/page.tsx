'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams, useParams } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

type State = 'loading' | 'success' | 'error'

const PLATFORM_LABELS: Record<string, string> = {
  google: 'Google Ads',
  meta:   'Meta Ads',
  tiktok: 'TikTok Ads',
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    }>
      <CallbackContent />
    </Suspense>
  )
}

function CallbackContent() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const params       = useParams<{ platform: string }>()

  const [state,   setState]   = useState<State>('loading')
  const [message, setMessage] = useState('')
  const calledRef = useRef(false) // prevent double-invocation in StrictMode

  const platform      = params.platform
  const platformLabel = PLATFORM_LABELS[platform] ?? platform

  useEffect(() => {
    if (calledRef.current) return
    calledRef.current = true

    const code  = searchParams.get('code')
    const stateParam = searchParams.get('state')
    const error = searchParams.get('error')

    // Provider returned an error (e.g. user denied)
    if (error) {
      setState('error')
      setMessage(
        error === 'access_denied'
          ? 'Acesso negado. Você recusou a permissão de acesso.'
          : `Erro retornado pela plataforma: ${error}`,
      )
      return
    }

    if (!code || !stateParam) {
      setState('error')
      setMessage('Parâmetros OAuth incompletos. Tente conectar novamente.')
      return
    }

    // Exchange the code via our backend
    apiClient
      .get(`/integrations/${platform}/callback`, {
        params: { code, state: stateParam },
      })
      .then((res) => {
        setState('success')
        setMessage(
          `${platformLabel} conectado com sucesso! Conta: ${res.data?.ad_account_name ?? ''}`,
        )
        // Redirect to integrations page after 2s
        setTimeout(() => {
          router.push('/integrations?connected=' + platform)
        }, 2000)
      })
      .catch((err) => {
        setState('error')
        setMessage(
          err?.response?.data?.message ??
            'Falha ao processar a autorização. Tente novamente.',
        )
      })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-lg text-center space-y-5">
        {state === 'loading' && (
          <>
            <div className="flex justify-center">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
            <h2 className="text-xl font-semibold">Conectando {platformLabel}…</h2>
            <p className="text-sm text-muted-foreground">
              Aguarde enquanto processamos a autorização.
            </p>
          </>
        )}

        {state === 'success' && (
          <>
            <div className="flex justify-center">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
            <h2 className="text-xl font-semibold text-green-700">Conexão realizada!</h2>
            <p className="text-sm text-muted-foreground">{message}</p>
            <p className="text-xs text-muted-foreground">Redirecionando…</p>
          </>
        )}

        {state === 'error' && (
          <>
            <div className="flex justify-center">
              <XCircle className="h-12 w-12 text-destructive" />
            </div>
            <h2 className="text-xl font-semibold text-destructive">Falha na conexão</h2>
            <p className="text-sm text-muted-foreground">{message}</p>
            <div className="flex gap-3 justify-center pt-2">
              <Button variant="outline" onClick={() => router.push('/integrations')}>
                Voltar para Integrações
              </Button>
              <Button onClick={() => router.push('/integrations')}>
                Tentar novamente
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
