import { create } from 'zustand'
import { authedFetch } from '@/stores/authStore'

export type LanguageCode = 'en' | 'ja' | 'ko'

export type Preferences = {
  primaryLanguage: LanguageCode
  targetLevel: string
  dailyMinutesGoal: number
  languages: LanguageCode[]
  goals: string[]
}

export type Me = {
  user: { id: string; email: string; nickname: string; avatarUrl?: string | null }
  preferences: Preferences
}

type MeState = {
  me: Me | null
  loading: boolean
  load: () => Promise<void>
  updatePreferences: (p: Preferences) => Promise<void>
}

export const useMeStore = create<MeState>((set, get) => ({
  me: null,
  loading: false,
  load: async () => {
    set({ loading: true })
    try {
      const data = await authedFetch<Me>('/api/me')
      set({ me: data, loading: false })
    } catch {
      set({ loading: false })
    }
  },
  updatePreferences: async (p) => {
    await authedFetch('/api/me/preferences', {
      method: 'PUT',
      body: JSON.stringify(p),
    })
    await get().load()
  },
}))

