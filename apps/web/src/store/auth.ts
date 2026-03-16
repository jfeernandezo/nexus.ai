import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthTokens, User } from '@nexus/shared'

interface AuthState {
  tokens: AuthTokens | null
  user: Omit<User, 'created_at' | 'updated_at'> | null
  isAuthenticated: boolean
  setAuth: (tokens: AuthTokens, user: Omit<User, 'created_at' | 'updated_at'>) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      tokens: null,
      user: null,
      isAuthenticated: false,

      setAuth: (tokens, user) => {
        set({ tokens, user, isAuthenticated: true })
      },

      logout: () => {
        set({ tokens: null, user: null, isAuthenticated: false })
        window.location.href = '/login'
      },
    }),
    {
      name: 'nexus-auth',
      partialize: (state) => ({
        tokens: state.tokens,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
