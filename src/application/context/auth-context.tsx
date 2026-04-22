import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  AuthUser,
} from '@/domain/models/auth'
import type { AuthContextValue } from '@/application/context/auth-contexts'
import { AuthContext } from '@/application/context/auth-contexts'
import {
  getCurrentAuthUser,
  signInWithEmailPassword as signInWithEmailPasswordRequest,
  signOutCurrentUser as signOutCurrentUserRequest,
  signUpWithEmailPassword as signUpWithEmailPasswordRequest,
  subscribeToAuthChanges,
} from '@/infrastructure/auth/supabase-auth-service'
import { isSupabaseConfigured } from '@/infrastructure/supabase/supabase-client'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  async function syncCurrentUser() {
    const currentUser = await getCurrentAuthUser()
    setUser(currentUser)
    return currentUser
  }

  useEffect(() => {
    let isMounted = true

    async function hydrateAuth() {
      if (!isSupabaseConfigured) {
        if (isMounted) {
          setIsLoading(false)
        }

        return
      }

      try {
        const currentUser = await getCurrentAuthUser()

        if (isMounted) {
          setUser(currentUser)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    hydrateAuth()

    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      if (isMounted) {
        setUser(nextUser)
        setIsLoading(false)
      }
    })

    return () => {
      isMounted = false
      unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isConfigured: isSupabaseConfigured,
      signIn: async (credentials) => {
        const result = await signInWithEmailPasswordRequest(credentials)

        if (result.ok) {
          await syncCurrentUser()
        }

        return result
      },
      signUp: async (credentials) => {
        const result = await signUpWithEmailPasswordRequest(credentials)

        if (result.ok && !result.requiresEmailConfirmation) {
          await syncCurrentUser()
        }

        return result
      },
      signOut: async () => {
        const result = await signOutCurrentUserRequest()

        if (result.ok) {
          setUser(null)
        }

        return result
      },
    }),
    [isLoading, user]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
