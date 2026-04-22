export interface AuthUser {
  id: string
  email: string
  displayName: string
  emailConfirmedAt?: string
}

export interface AuthState {
  user: AuthUser | null
  isLoading: boolean
  isConfigured: boolean
}

export interface SignInCredentials {
  email: string
  password: string
}

export interface SignUpCredentials extends SignInCredentials {
  displayName: string
}

export interface AuthActionResult {
  ok: boolean
  message: string
  requiresEmailConfirmation?: boolean
}
