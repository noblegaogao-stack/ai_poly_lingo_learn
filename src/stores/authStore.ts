import { create } from 'zustand'
import { apiFetch } from '@/lib/api'

type User = { id: string; email: string; nickname: string; avatarUrl?: string | null }

type AuthState = {
  accessToken: string | null
  refreshToken: string | null
  user: User | null
  hydrate: () => void
  setTokens: (accessToken: string | null, refreshToken: string | null) => void
  setUser: (user: User | null) => void
  logout: () => Promise<void>
  login: (input: { email: string; password: string }) => Promise<void>
  register: (input: { email: string; password: string; nickname: string }) => Promise<void>
  refresh: () => Promise<void>
}

const LS_ACCESS = 'lf_access'
const LS_REFRESH = 'lf_refresh'
const LS_USER = 'lf_user'

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  hydrate: () => {
    const accessToken = localStorage.getItem(LS_ACCESS)
    const refreshToken = localStorage.getItem(LS_REFRESH)
    const userRaw = localStorage.getItem(LS_USER)
    set({
      accessToken: accessToken || null,
      refreshToken: refreshToken || null,
      user: userRaw ? (JSON.parse(userRaw) as User) : null,
    })
  },
  setTokens: (accessToken, refreshToken) => {
    set({ accessToken, refreshToken })
    if (accessToken) localStorage.setItem(LS_ACCESS, accessToken)
    else localStorage.removeItem(LS_ACCESS)
    if (refreshToken) localStorage.setItem(LS_REFRESH, refreshToken)
    else localStorage.removeItem(LS_REFRESH)
  },
  setUser: (user) => {
    set({ user })
    if (user) localStorage.setItem(LS_USER, JSON.stringify(user))
    else localStorage.removeItem(LS_USER)
  },
  logout: async () => {
    const rt = get().refreshToken
    get().setTokens(null, null)
    get().setUser(null)
    if (rt) {
      try {
        await apiFetch('/api/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken: rt }),
        })
      } catch {
      }
    }
  },
  login: async ({ email, password }) => {
    const data = await apiFetch<{
      accessToken: string
      refreshToken: string
      user: User
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    get().setTokens(data.accessToken, data.refreshToken)
    get().setUser(data.user)
  },
  register: async ({ email, password, nickname }) => {
    const data = await apiFetch<{
      accessToken: string
      refreshToken: string
      user: User
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, nickname }),
    })
    get().setTokens(data.accessToken, data.refreshToken)
    get().setUser(data.user)
  },
  refresh: async () => {
    const rt = get().refreshToken
    if (!rt) throw new Error('NO_REFRESH')
    const data = await apiFetch<{ accessToken: string; refreshToken: string }>(
      '/api/auth/refresh',
      {
        method: 'POST',
        body: JSON.stringify({ refreshToken: rt }),
      },
    )
    get().setTokens(data.accessToken, data.refreshToken)
  },
}))

export async function authedFetch<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  const { accessToken, refresh, logout } = useAuthStore.getState()
  const headers = {
    ...(init?.headers ?? {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  }

  try {
    return await apiFetch<T>(input, { ...init, headers })
  } catch (e) {
    const code = (e as Error & { code?: string }).code ?? (e as Error).message
    if (code === 'UNAUTHORIZED') {
      try {
        await refresh()
        const { accessToken: at2 } = useAuthStore.getState()
        return await apiFetch<T>(input, {
          ...init,
          headers: {
            ...(init?.headers ?? {}),
            ...(at2 ? { Authorization: `Bearer ${at2}` } : {}),
          },
        })
      } catch {
        await logout()
      }
    }
    throw e
  }
}

