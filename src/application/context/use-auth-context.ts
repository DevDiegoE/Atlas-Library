import { useContext } from 'react'
import { AuthContext } from '@/application/context/auth-contexts'

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return context
}
