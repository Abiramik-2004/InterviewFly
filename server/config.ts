
import { randomBytes } from 'node:crypto'

import {
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'

import path from 'node:path'

const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.VERCEL === '1'

const isTest =
  process.env.NODE_ENV === 'test'

const dataDirectory = path.resolve('data')

/* =========================
   VALIDATE ENCRYPTION SECRET
========================= */

function decodeSecret(value: string): Buffer {
  const normalized = value.trim()

  const secret = Buffer.from(
    normalized,
    'base64'
  )

  if (
    secret.length !== 32 ||
    secret.toString('base64') !== normalized
  ) {
    throw new Error(
      'KEY_ENCRYPTION_SECRET must be a valid Base64-encoded 32-byte secret.'
    )
  }

  return secret
}

/* =========================
   GET ENCRYPTION SECRET
========================= */

function getEncryptionSecret(): Buffer {
  const configuredSecret =
    process.env.KEY_ENCRYPTION_SECRET

  if (configuredSecret !== undefined) {
    return decodeSecret(configuredSecret)
  }

  if (isProduction || isTest) {
    throw new Error(
      'KEY_ENCRYPTION_SECRET must be configured outside local development.'
    )
  }

  // Create local storage only during development
  mkdirSync(dataDirectory, {
    recursive: true,
  })

  const secretPath = path.join(
    dataDirectory,
    '.dev-secret'
  )

  try {
    return decodeSecret(
      readFileSync(secretPath, 'utf8')
    )
  } catch (error) {
    const fileError =
      error as NodeJS.ErrnoException

    if (fileError.code !== 'ENOENT') {
      throw error
    }
  }

  const secret = randomBytes(32)

  try {
    writeFileSync(
      secretPath,
      secret.toString('base64'),
      {
        encoding: 'utf8',
        flag: 'wx',
        mode: 0o600,
      }
    )

    return secret
  } catch (error) {
    const fileError =
      error as NodeJS.ErrnoException

    if (fileError.code === 'EEXIST') {
      return decodeSecret(
        readFileSync(secretPath, 'utf8')
      )
    }

    throw error
  }
}

/* =========================
   DATABASE CONFIGURATION
========================= */

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim()

  if (isProduction) {
    if (!url || url.startsWith('file:')) {
      throw new Error(
        'A remote DATABASE_URL is required in production.'
      )
    }

    if (!process.env.DATABASE_AUTH_TOKEN?.trim()) {
      throw new Error(
        'DATABASE_AUTH_TOKEN is required in production.'
      )
    }
  }

  return url || 'file:./data/app.db'
}

/* =========================
   SERVER PORT
========================= */

function getPort(): number {
  const port = Number(
    process.env.PORT || '8787'
  )

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error('Invalid server PORT.')
  }

  return port
}

/* =========================
   SERVER CONFIGURATION
========================= */

export const config = {
  port: getPort(),

  databaseUrl: getDatabaseUrl(),

  databaseAuthToken:
    process.env.DATABASE_AUTH_TOKEN ||
    undefined,

  encryptionSecret: getEncryptionSecret(),

  sessionDurationMs:
    7 * 24 * 60 * 60 * 1000,

  cookieName: 'interviewfly_session',

  cookieSecure: isProduction,

  trustProxy:
    process.env.TRUST_PROXY === 'true',
}
