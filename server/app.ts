
import express from 'express'
import { randomUUID } from 'node:crypto'

import { config } from './config.js'
import { db } from './db.js'

import {
  createSessionToken,
  decryptApiKey,
  encryptApiKey,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from './crypto.js'

import {
  isApiProvider,
  isValidApiKey,
  isValidEmail,
  isValidPassword,
  validatePassword,
} from './validation.js'

import { createRateLimiter } from './rateLimit.js'

/* =========================
   TYPES
========================= */

type User = {
  id: string
  email: string
}

type AuthenticatedRequest = express.Request & {
  user?: User
}

/* =========================
   READ COOKIE
========================= */

function readCookie(
  cookieHeader: string | undefined,
  cookieName: string
): string | undefined {
  if (!cookieHeader) return undefined

  const cookies = cookieHeader.split(';')

  for (const cookie of cookies) {
    const separator = cookie.indexOf('=')

    if (separator === -1) continue

    const name = cookie.slice(0, separator).trim()

    const value = cookie.slice(separator + 1).trim()

    if (name === cookieName) {
      return value
    }
  }

  return undefined
}

/* =========================
   SET SESSION COOKIE
========================= */

function setSessionCookie(
  res: express.Response,
  token: string
): void {
  const cookie = [
    `${config.cookieName}=${token}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    `Max-Age=${Math.floor(
      config.sessionDurationMs / 1000
    )}`,
    ...(config.cookieSecure ? ['Secure'] : []),
  ].join('; ')

  res.setHeader('Set-Cookie', cookie)
}

/* =========================
   CLEAR SESSION COOKIE
========================= */

function clearSessionCookie(
  res: express.Response
): void {
  const cookie = [
    `${config.cookieName}=`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    'Max-Age=0',
    ...(config.cookieSecure ? ['Secure'] : []),
  ].join('; ')

  res.setHeader('Set-Cookie', cookie)
}

/* =========================
   CREATE USER SESSION
========================= */

async function createUserSession(
  userId: string,
  res: express.Response
): Promise<void> {
  const token = createSessionToken()

  const tokenHash = hashSessionToken(token)

  const now = Date.now()

  const expiresAt =
    now + config.sessionDurationMs

  await db.execute({
    sql: `
      INSERT INTO sessions (
        token_hash,
        user_id,
        expires_at,
        created_at
      )
      VALUES (?, ?, ?, ?)
    `,
    args: [
      tokenHash,
      userId,
      expiresAt,
      now,
    ],
  })

  setSessionCookie(res, token)
}

/* =========================
   AUTHENTICATION MIDDLEWARE
========================= */

async function requireAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  try {
    const token = readCookie(
      req.headers.cookie,
      config.cookieName
    )

    if (
      !token ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      res.status(401).json({
        error: 'Please log in.',
      })

      return
    }

    const tokenHash = hashSessionToken(token)

    const result = await db.execute({
      sql: `
        SELECT
          users.id,
          users.email,
          sessions.expires_at
        FROM sessions
        JOIN users
          ON users.id = sessions.user_id
        WHERE sessions.token_hash = ?
        LIMIT 1
      `,
      args: [tokenHash],
    })

    const session = result.rows[0]

    if (!session) {
      res.status(401).json({
        error: 'Session not found.',
      })

      return
    }

    if (
      Number(session.expires_at) <= Date.now()
    ) {
      await db.execute({
        sql: `
          DELETE FROM sessions
          WHERE token_hash = ?
        `,
        args: [tokenHash],
      })

      clearSessionCookie(res)

      res.status(401).json({
        error: 'Session expired.',
      })

      return
    }

    req.user = {
      id: String(session.id),
      email: String(session.email),
    }

    next()
  } catch {
    res.status(500).json({
      error: 'Authentication failed.',
    })
  }
}

/* =========================
   GET AUTHENTICATED USER
========================= */

function getUser(
  req: AuthenticatedRequest
): User {
  if (!req.user) {
    throw new Error(
      'Authenticated user is missing.'
    )
  }

  return req.user
}

/* =========================
   CREATE EXPRESS APP
========================= */

export function createApp() {
  const app = express()

  app.disable('x-powered-by')

  if (config.trustProxy) {
    app.set('trust proxy', 1)
  }

  app.use(
    express.json({
      limit: '16kb',
    })
  )

  const authLimiter = createRateLimiter(
    10,
    15 * 60 * 1000
  )

  /* =========================
     HEALTH CHECK
  ========================= */

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
    })
  })

  /* =========================
     SIGNUP
  ========================= */

  app.post(
    '/api/auth/signup',
    authLimiter,
    async (req, res) => {
      try {
        const email = req.body?.email

        const password = req.body?.password

        // Validate email

        if (!isValidEmail(email)) {
          res.status(400).json({
            error: 'Enter a valid email address.',
          })

          return
        }

        // Validate password length

        if (!isValidPassword(password)) {
          res.status(400).json({
            error:
              'Password must contain 8 to 128 characters.',
          })

          return
        }

        // Validate password strength

        const passwordError = validatePassword(
          password,
          email
        )

        if (passwordError) {
          res.status(400).json({
            error: passwordError,
          })

          return
        }

        // Normalize email

        const normalizedEmail = email
          .trim()
          .toLowerCase()

        // Check existing account

        const existing = await db.execute({
          sql: `
            SELECT id
            FROM users
            WHERE email = ?
            LIMIT 1
          `,
          args: [normalizedEmail],
        })

        if (existing.rows.length > 0) {
          res.status(409).json({
            error:
              'An account with this email already exists.',
          })

          return
        }

        // Create new account

        const userId = randomUUID()

        const passwordHash =
          await hashPassword(password)

        const now = Date.now()

        await db.execute({
          sql: `
            INSERT INTO users (
              id,
              email,
              password_hash,
              created_at
            )
            VALUES (?, ?, ?, ?)
          `,
          args: [
            userId,
            normalizedEmail,
            passwordHash,
            now,
          ],
        })

        // Create authenticated session

        await createUserSession(
          userId,
          res
        )

        res.status(201).json({
          user: {
            id: userId,
            email: normalizedEmail,
          },
        })
      } catch {
        res.status(500).json({
          error: 'Could not create account.',
        })
      }
    }
  )

  /* =========================
     LOGIN
  ========================= */

  app.post(
    '/api/auth/login',
    authLimiter,
    async (req, res) => {
      try {
        const email = req.body?.email

        const password = req.body?.password

        if (
          !isValidEmail(email) ||
          !isValidPassword(password)
        ) {
          res.status(400).json({
            error:
              'Enter a valid email and password.',
          })

          return
        }

        const normalizedEmail = email
          .trim()
          .toLowerCase()

        const result = await db.execute({
          sql: `
            SELECT
              id,
              email,
              password_hash
            FROM users
            WHERE email = ?
            LIMIT 1
          `,
          args: [normalizedEmail],
        })

        const user = result.rows[0]

        if (
          !user ||
          !(await verifyPassword(
            password,
            String(user.password_hash)
          ))
        ) {
          res.status(401).json({
            error: 'Invalid email or password.',
          })

          return
        }

        const userId = String(user.id)

        await createUserSession(
          userId,
          res
        )

        res.json({
          user: {
            id: userId,
            email: String(user.email),
          },
        })
      } catch {
        res.status(500).json({
          error: 'Could not log in.',
        })
      }
    }
  )

  /* =========================
     LOGOUT
  ========================= */

  app.post(
    '/api/auth/logout',
    async (req, res) => {
      try {
        const token = readCookie(
          req.headers.cookie,
          config.cookieName
        )

        if (
          token &&
          /^[a-f0-9]{64}$/i.test(token)
        ) {
          await db.execute({
            sql: `
              DELETE FROM sessions
              WHERE token_hash = ?
            `,
            args: [
              hashSessionToken(token),
            ],
          })
        }

        clearSessionCookie(res)

        res.json({
          success: true,
        })
      } catch {
        res.status(500).json({
          error: 'Could not log out.',
        })
      }
    }
  )

  /* =========================
     CURRENT USER
  ========================= */

  app.get(
    '/api/auth/me',
    requireAuth,
    (req, res) => {
      const user = getUser(req)

      res.setHeader(
        'Cache-Control',
        'no-store'
      )

      res.json({
        user,
      })
    }
  )

  /* =========================
     API KEY STATUS
  ========================= */

  app.get(
    '/api/keys',
    requireAuth,
    async (req, res) => {
      try {
        const user = getUser(req)

        const result = await db.execute({
          sql: `
            SELECT provider
            FROM api_keys
            WHERE user_id = ?
          `,
          args: [user.id],
        })

        const configured = result.rows.map(
          (row) => String(row.provider)
        )

        res.setHeader(
          'Cache-Control',
          'no-store'
        )

        res.json({
          keys: {
            groq:
              configured.includes('groq'),

            gemini:
              configured.includes('gemini'),

            deepgram:
              configured.includes('deepgram'),
          },
        })
      } catch {
        res.status(500).json({
          error:
            'Could not retrieve API key status.',
        })
      }
    }
  )

  /* =========================
     SAVE API KEY
  ========================= */

  app.put(
    '/api/keys/:provider',
    requireAuth,
    async (req, res) => {
      try {
        const user = getUser(req)

        const provider = req.params.provider

        const apiKey = req.body?.apiKey

        // Validate API provider

        if (!isApiProvider(provider)) {
          res.status(400).json({
            error: 'Unsupported API provider.',
          })

          return
        }

        // Validate API key

        if (!isValidApiKey(apiKey)) {
          res.status(400).json({
            error: 'Enter a valid API key.',
          })

          return
        }

        // Encrypt API key

        const encrypted = encryptApiKey(
          apiKey.trim(),
          user.id,
          provider
        )

        // Save or update encrypted key

        await db.execute({
          sql: `
            INSERT INTO api_keys (
              user_id,
              provider,
              iv,
              ciphertext,
              tag,
              updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?)

            ON CONFLICT(user_id, provider)
            DO UPDATE SET
              iv = excluded.iv,
              ciphertext = excluded.ciphertext,
              tag = excluded.tag,
              updated_at = excluded.updated_at
          `,
          args: [
            user.id,
            provider,
            encrypted.iv,
            encrypted.ciphertext,
            encrypted.tag,
            Date.now(),
          ],
        })

        res.json({
          success: true,
        })
      } catch {
        res.status(500).json({
          error: 'Could not save API key.',
        })
      }
    }
  )

  /* =========================
     RETRIEVE ONE API KEY
  ========================= */

  app.get(
    '/api/keys/:provider',
    requireAuth,
    async (req, res) => {
      try {
        const user = getUser(req)

        const provider = req.params.provider

        if (!isApiProvider(provider)) {
          res.status(400).json({
            error: 'Unsupported API provider.',
          })

          return
        }

        const result = await db.execute({
          sql: `
            SELECT
              iv,
              ciphertext,
              tag
            FROM api_keys
            WHERE user_id = ?
              AND provider = ?
            LIMIT 1
          `,
          args: [
            user.id,
            provider,
          ],
        })

        const row = result.rows[0]

        if (!row) {
          res.status(404).json({
            error: 'API key not configured.',
          })

          return
        }

        // Decrypt the authenticated user's key

        const apiKey = decryptApiKey(
          {
            iv: String(row.iv),

            ciphertext:
              String(row.ciphertext),

            tag: String(row.tag),
          },
          user.id,
          provider
        )

        res.setHeader(
          'Cache-Control',
          'no-store'
        )

        res.json({
          apiKey,
        })
      } catch {
        res.status(500).json({
          error: 'Could not retrieve API key.',
        })
      }
    }
  )

  /* =========================
     DELETE API KEY
  ========================= */

  app.delete(
    '/api/keys/:provider',
    requireAuth,
    async (req, res) => {
      try {
        const user = getUser(req)

        const provider = req.params.provider

        if (!isApiProvider(provider)) {
          res.status(400).json({
            error: 'Unsupported API provider.',
          })

          return
        }

        await db.execute({
          sql: `
            DELETE FROM api_keys
            WHERE user_id = ?
              AND provider = ?
          `,
          args: [
            user.id,
            provider,
          ],
        })

        res.json({
          success: true,
        })
      } catch {
        res.status(500).json({
          error: 'Could not delete API key.',
        })
      }
    }
  )

  return app
}
