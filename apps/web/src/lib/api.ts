import axios from 'axios'

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001') + '/api/v1'

export const apiClient = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

// Lê o access token do cookie (não-httpOnly)
function getTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|; )nexus-at=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : null
}

// Injeta Bearer token
apiClient.interceptors.request.use((config) => {
  const token = getTokenFromCookie()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let isRefreshing = false
let refreshQueue: Array<(token: string | null) => void> = []

function processQueue(token: string | null) {
  refreshQueue.forEach((cb) => cb(token))
  refreshQueue = []
}

// Refresh automático em 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error)
    }
    originalRequest._retry = true

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshQueue.push((token) => {
          if (!token) return reject(error)
          originalRequest.headers.Authorization = `Bearer ${token}`
          resolve(apiClient(originalRequest))
        })
      })
    }

    isRefreshing = true

    try {
      const { data } = await axios.post(
        `${BASE}/auth/refresh`,
        { refresh_token: '__use_cookie__' }, // o RT está no httpOnly cookie — backend lê via header ou body
        { withCredentials: true },
      )
      const newToken = data.tokens.access_token
      // Atualiza cookie nexus-at
      document.cookie = `nexus-at=${encodeURIComponent(newToken)}; path=/; max-age=${data.tokens.expires_in}; samesite=lax`
      processQueue(newToken)
      originalRequest.headers.Authorization = `Bearer ${newToken}`
      return apiClient(originalRequest)
    } catch {
      processQueue(null)
      // Limpa cookies e redireciona para login
      document.cookie = 'nexus-at=; path=/; max-age=0'
      document.cookie = 'nexus-rt=; path=/; max-age=0'
      window.location.href = '/login'
      return Promise.reject(error)
    } finally {
      isRefreshing = false
    }
  },
)
