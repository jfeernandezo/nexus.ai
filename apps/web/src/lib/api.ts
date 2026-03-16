import axios from 'axios'

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL + '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Inject auth token
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const raw = localStorage.getItem('nexus-auth')
    if (raw) {
      try {
        const { tokens } = JSON.parse(raw)
        if (tokens?.access_token) {
          config.headers.Authorization = `Bearer ${tokens.access_token}`
        }
      } catch {}
    }
  }
  return config
})

// Handle 401 -> redirect to login
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const raw = localStorage.getItem('nexus-auth')
        const { tokens } = JSON.parse(raw ?? '{}')

        if (tokens?.refresh_token) {
          const response = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/refresh`,
            { refresh_token: tokens.refresh_token },
          )
          const newTokens = response.data.tokens
          const stored = JSON.parse(raw ?? '{}')
          stored.tokens = newTokens
          localStorage.setItem('nexus-auth', JSON.stringify(stored))
          originalRequest.headers.Authorization = `Bearer ${newTokens.access_token}`
          return apiClient(originalRequest)
        }
      } catch {}

      localStorage.removeItem('nexus-auth')
      window.location.href = '/login'
    }

    return Promise.reject(error)
  },
)
