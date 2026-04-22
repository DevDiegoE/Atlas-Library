const CONTROL_CHARACTERS_REGEX = new RegExp(String.raw`[\x00-\x1F\x7F]`, 'g')
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface LoginFormValues {
  email: string
  password: string
}

export interface RegisterFormValues extends LoginFormValues {
  displayName: string
  confirmPassword: string
}

export interface AuthValidationErrors {
  displayName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

export function sanitizeEmail(value: string) {
  return value.trim().toLowerCase()
}

export function sanitizeDisplayName(value: string) {
  return value
    .replace(CONTROL_CHARACTERS_REGEX, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50)
}

export function validateLoginForm(values: LoginFormValues) {
  const errors: AuthValidationErrors = {}
  const email = sanitizeEmail(values.email)

  if (!email) {
    errors.email = 'Email is required.'
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.'
  }

  return errors
}

export function validateRegisterForm(values: RegisterFormValues) {
  const errors = validateLoginForm(values)
  const displayName = sanitizeDisplayName(values.displayName)

  if (!displayName) {
    errors.displayName = 'Display name is required.'
  } else if (displayName.length < 2) {
    errors.displayName = 'Display name must be at least 2 characters long.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  if (
    values.password &&
    (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password))
  ) {
    errors.password = 'Password must include at least one letter and one number.'
  }

  return errors
}

export function hasAuthValidationErrors(errors: AuthValidationErrors) {
  return Object.values(errors).some(Boolean)
}
