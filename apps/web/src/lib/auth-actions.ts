'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

async function callApi(path: string, body: unknown) {
  const res = await fetch(`${API}/api/v1${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  const data = await res.json()
  if (!res.ok) {
    const msg = data?.message
    throw new Error(Array.isArray(msg) ? msg[0] : (msg ?? 'Erro desconhecido'))
  }
  return data
}

function setTokenCookies(tokens: { access_token: string; refresh_token: string; expires_in: number }) {
  const cookieStore = cookies()
  const secure = process.env.NODE_ENV === 'production'

  // access_token — não httpOnly para que o axios client possa ler
  cookieStore.set('nexus-at', tokens.access_token, {
    httpOnly: false,
    secure,
    sameSite: 'lax',
    maxAge: tokens.expires_in,
    path: '/',
  })
  // refresh_token — httpOnly
  cookieStore.set('nexus-rt', tokens.refresh_token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60,
    path: '/',
  })
}

// ─── Register Agency ──────────────────────────────────────────
export async function registerAgencyAction(formData: {
  agencyName: string
  name: string
  email: string
  password: string
}): Promise<{ error?: string; user?: any }> {
  try {
    const data = await callApi('/auth/register-agency', formData)
    setTokenCookies(data.tokens)
    return { user: data.user }
  } catch (e: any) {
    return { error: e.message }
  }
}

// ─── Login ────────────────────────────────────────────────────
export async function loginAction(formData: {
  email: string
  password: string
}): Promise<{ error?: string; user?: any }> {
  try {
    const data = await callApi('/auth/login', formData)
    setTokenCookies(data.tokens)
    return { user: data.user }
  } catch (e: any) {
    return { error: e.message }
  }
}

// ─── Forgot Password ──────────────────────────────────────────
export async function forgotPasswordAction(email: string): Promise<{ error?: string }> {
  try {
    await callApi('/auth/forgot-password', { email })
    return {}
  } catch (e: any) {
    return { error: e.message }
  }
}

// ─── Reset Password ───────────────────────────────────────────
export async function resetPasswordAction(token: string, password: string): Promise<{ error?: string }> {
  try {
    await callApi('/auth/reset-password', { token, password })
    return {}
  } catch (e: any) {
    return { error: e.message }
  }
}

// ─── Verify Email ─────────────────────────────────────────────
export async function verifyEmailAction(token: string): Promise<{ error?: string }> {
  try {
    await callApi(`/auth/verify-email/${token}`, {})
    return {}
  } catch (e: any) {
    return { error: e.message }
  }
}

// ─── Logout ───────────────────────────────────────────────────
export async function logoutAction(): Promise<void> {
  const cookieStore = cookies()
  const token = cookieStore.get('nexus-at')?.value

  if (token) {
    try {
      await fetch(`${API}/api/v1/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
    } catch {}
  }

  cookieStore.delete('nexus-at')
  cookieStore.delete('nexus-rt')
  redirect('/login')
}

// ─── Get current user (server-side) ──────────────────────────
export async function getCurrentUser(): Promise<any | null> {
  const token = cookies().get('nexus-at')?.value
  if (!token) return null

  try {
    const res = await fetch(`${API}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}
