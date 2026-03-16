'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { verifyEmailAction } from '@/lib/auth-actions'

export default function VerifyEmailPage() {
  const { token } = useParams<{ token: string }>()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMsg, setErrorMsg] = useState('')
  const called = useRef(false)

  useEffect(() => {
    if (called.current) return
    called.current = true

    verifyEmailAction(token).then((result) => {
      if (result.error) {
        setStatus('error')
        setErrorMsg(result.error)
      } else {
        setStatus('success')
      }
    })
  }, [token])

  return (
    <Card className="border-0 shadow-none lg:border lg:shadow-sm">
      <CardContent className="pt-6">
        <div className="flex flex-col items-center text-center py-10 space-y-4">
          {status === 'loading' && (
            <>
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-muted-foreground">Verificando seu email...</p>
            </>
          )}
          {status === 'success' && (
            <>
              <CheckCircle2 className="h-14 w-14 text-green-500" />
              <div>
                <h2 className="text-xl font-semibold">Email verificado!</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Sua conta está ativa. Acesse o painel agora.
                </p>
              </div>
              <Link href="/dashboard">
                <Button>Ir para o dashboard</Button>
              </Link>
            </>
          )}
          {status === 'error' && (
            <>
              <XCircle className="h-14 w-14 text-destructive" />
              <div>
                <h2 className="text-xl font-semibold">Falha na verificação</h2>
                <p className="mt-2 text-sm text-muted-foreground">{errorMsg}</p>
              </div>
              <Link href="/login">
                <Button variant="outline">Voltar ao login</Button>
              </Link>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
