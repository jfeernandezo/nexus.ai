import { type NextRequest, NextResponse } from 'next/server'

const PUBLIC_PATHS = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]

const PROTECTED_PREFIXES = ['/dashboard', '/reports', '/ai', '/settings', '/campaigns', '/metrics', '/integrations', '/users']

function isTokenExpired(token: string): boolean {
  try {
    const [, payloadB64] = token.split('.')
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString())
    return (payload.exp ?? 0) < Date.now() / 1000
  } catch {
    return true
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Ignorar arquivos estáticos e API routes internas
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  const isPublicPath = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + '/'),
  )
  const isProtectedPath = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))

  const token = request.cookies.get('nexus-at')?.value
  const isAuthenticated = token && !isTokenExpired(token)

  // Redireciona para login se rota protegida e não autenticado
  if (isProtectedPath && !isAuthenticated) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }

  // Redireciona para dashboard se já autenticado e tenta acessar páginas de auth
  if (isPublicPath && isAuthenticated && !pathname.startsWith('/verify-email')) {
    const next = request.nextUrl.searchParams.get('next') ?? '/dashboard'
    const url = request.nextUrl.clone()
    url.pathname = next
    url.search = ''
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
