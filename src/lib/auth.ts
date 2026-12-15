export type User = {
  id: string
  email: string
}

type AuthResponse = {
  user: User
}

async function authRequest<T>(
  route: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers)

  if (options.body) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`/api/auth${route}`, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store',
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))

    throw new Error(
      data.error ||
      data.message ||
      `Request failed (${response.status})`
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export async function signup(
  email: string,
  password: string
): Promise<User> {
  const data = await authRequest<AuthResponse>(
    '/signup',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }
  )

  return data.user
}

export async function login(
  email: string,
  password: string
): Promise<User> {
  const data = await authRequest<AuthResponse>(
    '/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }
  )

  return data.user
}

export async function logout(): Promise<void> {
  await authRequest('/logout', {
    method: 'POST',
  })
}

export async function getCurrentUser(): Promise<User | null> {
  const response = await fetch('/api/auth/me', {
    credentials: 'include',
    cache: 'no-store',
  })

  if (response.status === 401) {
    return null
  }

  if (!response.ok) {
    throw new Error('Unable to verify your session.')
  }

  const data = (await response.json()) as AuthResponse

  return data.user
}