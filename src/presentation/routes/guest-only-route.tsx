import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/application/context/use-auth-context'
import { RouteFallback } from '@/presentation/components/route-fallback'

interface GuestOnlyRouteProps {
  children: ReactNode
}

interface GuestOnlyRouteState {
  from?: string
}

export function GuestOnlyRoute({ children }: GuestOnlyRouteProps) {
  const { user, isLoading } = useAuth()
  const location = useLocation()
  const state = location.state as GuestOnlyRouteState | null

  if (isLoading) {
    return <RouteFallback />
  }

  if (user) {
    return <Navigate replace to={state?.from ?? '/my-library'} />
  }

  return <>{children}</>
}
