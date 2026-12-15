
// @vitest-environment node

import { beforeAll, afterAll, describe, expect, it } from 'vitest'
import type { Server } from 'node:http'
import { randomUUID } from 'node:crypto'

process.env.NODE_ENV = 'test'
process.env.KEY_ENCRYPTION_SECRET = Buffer.alloc(32, 7).toString('base64')
process.env.DATABASE_URL = 'file:./data/interviewfly-test.db'

let server: Server
let baseUrl = ''

let userACookie = ''
let userBCookie = ''

const emailA = `user-a-${randomUUID()}@example.com`
const emailB = `user-b-${randomUUID()}@example.com`
const password = 'InterviewFlyTest123'

// HTTP request helper
async function request(
  route: string,
  options: RequestInit = {},
  cookie?: string
): Promise<Response> {
  const headers = new Headers(options.headers)

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (cookie) {
    headers.set('Cookie', cookie)
  }

  return fetch(`${baseUrl}${route}`, {
    ...options,
    headers,
  })
}

// JSON response helper
async function readJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T
}

// Session cookie helper
function getCookie(response: Response): string {
  const value = response.headers.get('set-cookie')

  if (!value) {
    throw new Error('Session cookie was not returned.')
  }

  return value.split(';')[0]
}

// Start test server
beforeAll(async () => {
  const { initializeDatabase } = await import('./db.js')
  const { createApp } = await import('./app.js')

  await initializeDatabase()

  const app = createApp()

  server = app.listen(0)

  await new Promise<void>((resolve) => {
    server.once('listening', resolve)
  })

  const address = server.address()

  if (!address || typeof address === 'string') {
    throw new Error('Could not determine test server address.')
  }

  baseUrl = `http://127.0.0.1:${address.port}`
},30000)

// Close test server
afterAll(async () => {
  if (!server) return

  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error)
      else resolve()
    })
  })
})
describe('InterviewFly backend', () => {

  it('returns a healthy status', async () => {
    const response = await request('/api/health')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
  })

  it('rejects a weak signup password', async () => {
    const response = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: emailA,
        password: '123',
      }),
    })

    expect(response.status).toBe(400)
  })

  it('creates a user account and session', async () => {
    const response = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: emailA,
        password,
      }),
    })

    expect(response.status).toBe(201)

    const data = await readJson<{
      user: {
        id: string
        email: string
      }
    }>(response)

    expect(data.user.email).toBe(emailA)
    expect(data.user.id).toBeTruthy()

    userACookie = getCookie(response)
  })

  it('does not allow duplicate email registration', async () => {
    const response = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: emailA,
        password,
      }),
    })

    expect(response.status).toBe(409)
  })

  it('returns the logged-in user', async () => {
    const response = await request(
      '/api/auth/me',
      {},
      userACookie
    )

    expect(response.status).toBe(200)

    const data = await readJson<{
      user: {
        id: string
        email: string
      }
    }>(response)

    expect(data.user.email).toBe(emailA)
  })

  it('rejects incorrect login credentials', async () => {
    const response = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: emailA,
        password: 'WrongPassword123',
      }),
    })

    expect(response.status).toBe(401)
  })

  it('allows another user to create a separate account', async () => {
    const response = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: emailB,
        password,
      }),
    })

    expect(response.status).toBe(201)

    userBCookie = getCookie(response)
  })

  it('saves an API key for the authenticated user', async () => {
    const response = await request(
      '/api/keys/groq',
      {
        method: 'PUT',
        body: JSON.stringify({
          apiKey: 'gsk_test_interviewfly_key_123',
        }),
      },
      userACookie
    )

    expect(response.status).toBe(200)
  })

  it('retrieves the saved API key for its owner', async () => {
    const response = await request(
      '/api/keys/groq',
      {},
      userACookie
    )

    expect(response.status).toBe(200)

    const data = await readJson<{
      apiKey: string
    }>(response)

    expect(data.apiKey).toBe('gsk_test_interviewfly_key_123')
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('does not expose one user API key to another user', async () => {
    const response = await request(
      '/api/keys/groq',
      {},
      userBCookie
    )

    expect(response.status).toBe(404)
  })

  it('rejects requests without a session', async () => {
    const response = await request('/api/keys')

    expect(response.status).toBe(401)
  })

  it('logs out the user and invalidates the session', async () => {
    const logoutResponse = await request(
      '/api/auth/logout',
      { method: 'POST' },
      userACookie
    )

    expect(logoutResponse.status).toBe(200)

    const meResponse = await request(
      '/api/auth/me',
      {},
      userACookie
    )

    expect(meResponse.status).toBe(401)
  })
})
