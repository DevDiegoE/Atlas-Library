import {
  hasAuthValidationErrors,
  sanitizeDisplayName,
  sanitizeEmail,
  validateLoginForm,
  validateRegisterForm,
} from '@/infrastructure/security/auth-validators'

describe('auth validators', () => {
  it('normalizes email and display name input', () => {
    expect(sanitizeEmail('  Diego@Example.COM ')).toBe('diego@example.com')
    expect(sanitizeDisplayName('  Diego   Romero \n')).toBe('Diego Romero')
  })

  it('validates login form fields', () => {
    const errors = validateLoginForm({
      email: 'wrong-email',
      password: 'short',
    })

    expect(errors.email).toBeTruthy()
    expect(errors.password).toBeTruthy()
    expect(hasAuthValidationErrors(errors)).toBe(true)
  })

  it('validates register password confirmation rules', () => {
    const errors = validateRegisterForm({
      displayName: 'D',
      email: 'reader@example.com',
      password: 'password',
      confirmPassword: 'different',
    })

    expect(errors.displayName).toBeTruthy()
    expect(errors.password).toBeTruthy()
    expect(errors.confirmPassword).toBeTruthy()
  })
})
