import { useAuthStore } from '@/stores/authStore'
import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

export function RequireAuth() {
  const { accessToken, hydrate } = useAuthStore()
  const loc = useLocation()

  useEffect(() => {
    hydrate()
  }, [hydrate])

  if (!accessToken) {
    return <Navigate to="/auth/login" replace state={{ from: loc.pathname }} />
  }

  return <Outlet />
}

