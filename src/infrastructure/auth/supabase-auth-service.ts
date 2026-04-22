import type { User } from '@supabase/supabase-js'
import type {
  AuthActionResult,
  AuthUser,
  SignInCredentials,
  SignUpCredentials,
} from '@/domain/models/auth'
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigMessage,
} from '@/infrastructure/supabase/supabase-client'

function mapAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user?.email) {
    return null
  }

  const metadataDisplayName =
    typeof user.user_metadata.display_name === 'string'
      ? user.user_metadata.display_name
      : ''

  const emailName = user.email.split('@')[0]?.replace(/[._-]+/g, ' ') ?? 'Reader'
  const fallbackName =
    emailName.length > 0
      ? emailName.replace(/\b\w/g, (character) => character.toUpperCase())
      : 'Reader'

  return {
    id: user.id,
    email: user.email,
    displayName: metadataDisplayName.trim() || fallbackName,
    emailConfirmedAt: user.email_confirmed_at ?? undefined,
  }
}

export async function getCurrentAuthUser() {
  if (!supabase) {
    return null
  }

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    throw error
  }

  return mapAuthUser(session?.user)
}

export function subscribeToAuthChanges(listener: (user: AuthUser | null) => void) {
  if (!supabase) {
    return () => undefined
  }

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    listener(mapAuthUser(session?.user))
  })

  return () => subscription.unsubscribe()
}

export async function signInWithEmailPassword(
  credentials: SignInCredentials
): Promise<AuthActionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      message: supabaseConfigMessage,
    }
  }

  const { error } = await supabase.auth.signInWithPassword(credentials)

  if (error) {
    return {
      ok: false,
      message: error.message,
    }
  }

  return {
    ok: true,
    message: 'Welcome back. Your library is ready.',
  }
}

export async function signUpWithEmailPassword(
  credentials: SignUpCredentials
): Promise<AuthActionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      message: supabaseConfigMessage,
    }
  }

  const emailRedirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth/login?confirmed=true`
      : undefined

  const { data, error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: {
      emailRedirectTo,
      data: {
        display_name: credentials.displayName,
      },
    },
  })

  if (error) {
    return {
      ok: false,
      message: error.message,
    }
  }

  if (data.session) {
    return {
      ok: true,
      message: 'Your account has been created and you are now signed in.',
      requiresEmailConfirmation: false,
    }
  }

  return {
    ok: true,
    message:
      'Your account has been created. Check your email to confirm it before signing in.',
    requiresEmailConfirmation: true,
  }
}

export async function signOutCurrentUser(): Promise<AuthActionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      message: supabaseConfigMessage,
    }
  }

  const { error } = await supabase.auth.signOut()

  if (error) {
    return {
      ok: false,
      message: error.message,
    }
  }

  return {
    ok: true,
    message: 'You have signed out successfully.',
  }
}
