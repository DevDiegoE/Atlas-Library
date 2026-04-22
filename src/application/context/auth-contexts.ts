import { createContext } from 'react'
import type {
  AuthActionResult,
  AuthState,
  SignInCredentials,
  SignUpCredentials,
} from '@/domain/models/auth'

export interface AuthContextValue extends AuthState {
  signIn: (credentials: SignInCredentials) => Promise<AuthActionResult>
  signUp: (credentials: SignUpCredentials) => Promise<AuthActionResult>
  signOut: () => Promise<AuthActionResult>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
