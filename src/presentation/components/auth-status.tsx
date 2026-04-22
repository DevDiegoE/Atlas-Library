import { LoaderCircle, LogOut, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/application/context/use-auth-context'

export function AuthStatus() {
  const navigate = useNavigate()
  const { user, isLoading, signOut } = useAuth()
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function handleSignOut() {
    setIsSigningOut(true)

    try {
      const result = await signOut()

      if (result.ok) {
        navigate('/', { replace: true })
      }
    } finally {
      setIsSigningOut(false)
    }
  }

  if (isLoading) {
    return (
      <div className="auth-status auth-status--loading" aria-live="polite">
        <LoaderCircle size={16} className="spin" aria-hidden="true" />
        <span>Checking session</span>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="auth-status auth-status--guest">
        <Link className="auth-status__link" to="/auth/login">
          Sign in
        </Link>
        <Link className="button button--primary button--small" to="/auth/register">
          Create account
        </Link>
      </div>
    )
  }

  return (
    <div className="auth-status auth-status--active">
      <div className="auth-status__user">
        <span className="auth-status__avatar" aria-hidden="true">
          <UserRound size={15} />
        </span>
        <div className="auth-status__meta">
          <strong>{user.displayName}</strong>
          <span>{user.email}</span>
        </div>
      </div>

      <button
        className="button button--secondary button--small"
        type="button"
        onClick={() => void handleSignOut()}
        disabled={isSigningOut}
      >
        <LogOut size={15} aria-hidden="true" />
        <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
      </button>
    </div>
  )
}
