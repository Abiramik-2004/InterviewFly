
export const PROVIDERS = [
  'groq',
  'gemini',
  'deepgram',
] as const

export type ApiProvider = (typeof PROVIDERS)[number]

export type Provider = ApiProvider

/* =========================
   API PROVIDER VALIDATION
========================= */

export function isApiProvider(
  value: unknown
): value is ApiProvider {
  return (
    typeof value === 'string' &&
    PROVIDERS.includes(value as ApiProvider)
  )
}

export const isProvider = isApiProvider

/* =========================
   EMAIL VALIDATION
========================= */

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export const normalizeUsername = normalizeEmail

export function isValidEmail(
  value: unknown
): value is string {
  if (typeof value !== 'string') {
    return false
  }

  const email = normalizeEmail(value)

  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  )
}

/* =========================
   USERNAME VALIDATION
   Legacy compatibility
========================= */

export function validateUsername(
  value: unknown
): string | null {
  if (typeof value !== 'string') {
    return 'Enter your email address.'
  }

  const username = normalizeUsername(value)

  if (username.includes('@')) {
    return isValidEmail(username)
      ? null
      : 'Enter a valid email address.'
  }

  if (
    username.length < 3 ||
    username.length > 24
  ) {
    return 'Username must be 3 to 24 characters.'
  }

  if (!/^[a-z0-9_]+$/.test(username)) {
    return 'Username can only use letters, numbers and underscores.'
  }

  return null
}

/* =========================
   PASSWORD VALIDATION
========================= */

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  'qwerty123',
  'iloveyou',
  'admin123',
  'welcome1',
  'letmein123',
  'abc12345',
  'passw0rd',
  'changeme',
  'interviewfly',
])

export function isValidPassword(
  value: unknown
): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    value.length <= 128
  )
}

export function validatePassword(
  value: unknown,
  username = ''
): string | null {
  if (typeof value !== 'string') {
    return 'Enter a password.'
  }

  if (value.length < 8) {
    return 'Password must be at least 8 characters.'
  }

  if (value.length > 128) {
    return 'Password must be 128 characters or fewer.'
  }

  if (COMMON_PASSWORDS.has(value.toLowerCase())) {
    return 'That password is too common. Choose a different one.'
  }

  if (
    username &&
    value.toLowerCase() === normalizeUsername(username)
  ) {
    return 'Password cannot be the same as your email or username.'
  }

  return null
}

/* =========================
   API KEY VALIDATION
========================= */

export function validateApiKey(
  value: unknown
): string | null {
  if (typeof value !== 'string') {
    return 'Enter an API key.'
  }

  const key = value.trim()

  if (key.length < 8 || key.length > 512) {
    return 'That does not look like a valid API key.'
  }

  if (/\s/.test(key)) {
    return 'API keys cannot contain spaces.'
  }

  return null
}

export function isValidApiKey(
  value: unknown
): value is string {
  return validateApiKey(value) === null
}
