import {
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/application/context/use-auth-context'
import {
  hasAuthValidationErrors,
  sanitizeDisplayName,
  sanitizeEmail,
  validateLoginForm,
  validateRegisterForm,
  type AuthValidationErrors,
} from '@/infrastructure/security/auth-validators'

interface AuthRouteState {
  from?: string
}

export function AuthPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, signUp, isConfigured } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [submitMessage, setSubmitMessage] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [errors, setErrors] = useState<AuthValidationErrors>({})
  const [values, setValues] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const isRegisterMode = location.pathname.includes('/register')
  const routeState = location.state as AuthRouteState | null
  const redirectTo = routeState?.from ?? '/my-library'
  const confirmedMessage = useMemo(() => {
    const searchParams = new URLSearchParams(location.search)

    if (searchParams.get('confirmed') === 'true') {
      return 'Your email confirmation was received. You can sign in now.'
    }

    return ''
  }, [location.search])

  const registerBenefits = [
    'Private shelves for loans, reservations, and reading progress.',
    'Cleaner account flow with email verification support.',
    'A dedicated space to keep your university library activity organized.',
  ]

  function setMode(nextMode: 'login' | 'register') {
    setSubmitMessage('')
    setSubmitError('')
    setErrors({})

    navigate(nextMode === 'login' ? '/auth/login' : '/auth/register', {
      replace: true,
      state: location.state,
    })
  }

  function updateField(field: keyof typeof values, nextValue: string) {
    setValues((currentValue) => ({
      ...currentValue,
      [field]: nextValue,
    }))
    setErrors((currentValue) => ({
      ...currentValue,
      [field]: undefined,
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitMessage('')
    setSubmitError('')

    const nextValues = {
      ...values,
      displayName: sanitizeDisplayName(values.displayName),
      email: sanitizeEmail(values.email),
    }

    const validationErrors = isRegisterMode
      ? validateRegisterForm(nextValues)
      : validateLoginForm(nextValues)

    setErrors(validationErrors)

    if (hasAuthValidationErrors(validationErrors)) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = isRegisterMode
        ? await signUp({
            displayName: nextValues.displayName,
            email: nextValues.email,
            password: nextValues.password,
          })
        : await signIn({
            email: nextValues.email,
            password: nextValues.password,
          })

      if (!result.ok) {
        setSubmitError(result.message)
        return
      }

      setSubmitMessage(result.message)

      if (!isRegisterMode || !result.requiresEmailConfirmation) {
        navigate(redirectTo, { replace: true })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="page page--auth">
      <section className="content-section content-section--compact">
        <div className="container auth-center">
          <div className="auth-stack">
            <section className="auth-top">
              <div className="auth-top__badge">
                <BookOpen size={14} aria-hidden="true" />
                <span>Atlas reader access</span>
              </div>

              <div className="auth-intro">
                <h1>{isRegisterMode ? 'Create your account' : 'Welcome back'}</h1>
                <p>
                  {isRegisterMode
                    ? 'Build your personal library workspace for loans, reservations, and reading progress.'
                    : 'Sign in to continue managing your shelves, checkouts, and reading tracker.'}
                </p>
              </div>

              <div className="auth-toggle" role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isRegisterMode}
                  className={isRegisterMode ? 'auth-toggle-button' : 'auth-toggle-button active'}
                  onClick={() => setMode('login')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isRegisterMode}
                  className={isRegisterMode ? 'auth-toggle-button active' : 'auth-toggle-button'}
                  onClick={() => setMode('register')}
                >
                  Sign Up
                </button>
              </div>
            </section>

            <section className="auth-panel" aria-labelledby="auth-title">
              <div className="auth-panel__header">
                <span className="auth-panel__eyebrow">
                  {isRegisterMode ? 'Reader onboarding' : 'Secure session'}
                </span>
                <h2 id="auth-title">
                  {isRegisterMode ? 'Register with email' : 'Sign in with email'}
                </h2>
                <p>
                  {isRegisterMode
                    ? 'Use a university-style identity to keep your activity and saved books in one place.'
                    : 'Use the same email you registered with to continue into your library.'}
                </p>
              </div>

              {confirmedMessage ? (
                <p className="form-message form-message--success" role="status">
                  {confirmedMessage}
                </p>
              ) : null}

              {submitMessage ? (
                <p className="form-message form-message--success" role="status">
                  {submitMessage}
                </p>
              ) : null}

              {submitError ? (
                <p className="form-message form-message--error" role="alert">
                  {submitError}
                </p>
              ) : null}

              {!isConfigured ? (
                <div className="auth-setup" role="alert">
                  <strong>Supabase is not configured yet.</strong>
                  <p>
                    Add the project URL and publishable key to your environment files to activate
                    login and registration.
                  </p>
                </div>
              ) : null}

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {isRegisterMode ? (
                  <label className="auth-field">
                    <span>Display name</span>
                    <div className="auth-field__control">
                      <UserRound size={16} aria-hidden="true" />
                      <input
                        type="text"
                        name="displayName"
                        value={values.displayName}
                        onChange={(event) => updateField('displayName', event.target.value)}
                        placeholder="Diego"
                        autoComplete="name"
                        aria-invalid={Boolean(errors.displayName)}
                        aria-describedby={errors.displayName ? 'display-name-error' : undefined}
                      />
                    </div>
                    {errors.displayName ? (
                      <small id="display-name-error" className="auth-field__error">
                        {errors.displayName}
                      </small>
                    ) : null}
                  </label>
                ) : null}

                <label className="auth-field">
                  <span>Email</span>
                  <div className="auth-field__control">
                    <Mail size={16} aria-hidden="true" />
                    <input
                      type="email"
                      name="email"
                      value={values.email}
                      onChange={(event) => updateField('email', event.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                    />
                  </div>
                  {errors.email ? (
                    <small id="email-error" className="auth-field__error">
                      {errors.email}
                    </small>
                  ) : null}
                </label>

                <label className="auth-field">
                  <span>Password</span>
                  <div className="auth-field__control auth-field__control--password">
                    <LockKeyhole size={16} aria-hidden="true" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={values.password}
                      onChange={(event) => updateField('password', event.target.value)}
                      placeholder="At least 8 characters"
                      autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? 'password-error' : undefined}
                    />
                    <button
                      type="button"
                      className="auth-icon-button"
                      onClick={() => setShowPassword((currentValue) => !currentValue)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                    </button>
                  </div>
                  {errors.password ? (
                    <small id="password-error" className="auth-field__error">
                      {errors.password}
                    </small>
                  ) : null}
                  {isRegisterMode ? (
                    <p className="auth-field__hint">
                      Use at least 8 characters with one letter and one number.
                    </p>
                  ) : null}
                </label>

                {isRegisterMode ? (
                  <label className="auth-field">
                    <span>Confirm password</span>
                    <div className="auth-field__control">
                      <LockKeyhole size={16} aria-hidden="true" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={values.confirmPassword}
                        onChange={(event) => updateField('confirmPassword', event.target.value)}
                        placeholder="Repeat your password"
                        autoComplete="new-password"
                        aria-invalid={Boolean(errors.confirmPassword)}
                        aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
                      />
                    </div>
                    {errors.confirmPassword ? (
                      <small id="confirm-password-error" className="auth-field__error">
                        {errors.confirmPassword}
                      </small>
                    ) : null}
                  </label>
                ) : null}

                <button
                  className="auth-submit"
                  type="submit"
                  disabled={isSubmitting || !isConfigured}
                >
                  <span className="auth-submit__content">
                    {isSubmitting
                      ? isRegisterMode
                        ? 'Creating account...'
                        : 'Signing in...'
                      : isRegisterMode
                        ? 'Create account'
                        : 'Sign in'}
                    {!isSubmitting ? <ArrowRight size={16} aria-hidden="true" /> : null}
                  </span>
                </button>
              </form>

              <p className="auth-panel__switch">
                {isRegisterMode ? 'Already have an account?' : 'Need an account?'}{' '}
                <Link to={isRegisterMode ? '/auth/login' : '/auth/register'}>
                  {isRegisterMode ? 'Sign in here' : 'Create one here'}
                </Link>
              </p>

              {isRegisterMode ? (
                <div className="auth-benefits">
                  {registerBenefits.map((item) => (
                    <div key={item} className="auth-benefit">
                      <span className="auth-benefit__icon" aria-hidden="true">
                        <Check size={14} />
                      </span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          </div>
        </div>
      </section>
    </div>
  )
}
