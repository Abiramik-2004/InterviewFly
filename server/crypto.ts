
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto'

import { config } from './config.js'

import type {
  ApiProvider,
} from './validation.js'

/* =========================
   PASSWORD CONFIGURATION
========================= */

const PASSWORD_KEY_LENGTH = 64

const PASSWORD_COST = 16384

const PASSWORD_BLOCK_SIZE = 8

const PASSWORD_PARALLELIZATION = 1

const PASSWORD_SALT_LENGTH = 16

/* =========================
   DERIVE PASSWORD KEY
========================= */

function derivePasswordKey(
  password: string,
  salt: Buffer
): Promise<Buffer> {
  return new Promise<Buffer>(
    (resolve, reject) => {
      scryptCallback(
        password,
        salt,
        PASSWORD_KEY_LENGTH,
        {
          N: PASSWORD_COST,
          r: PASSWORD_BLOCK_SIZE,
          p: PASSWORD_PARALLELIZATION,
          maxmem: 64 * 1024 * 1024,
        },
        (error, derivedKey) => {
          if (error) {
            reject(error)
            return
          }

          resolve(derivedKey)
        }
      )
    }
  )
}

/* =========================
   HASH PASSWORD
========================= */

export async function hashPassword(
  password: string
): Promise<string> {
  const salt = randomBytes(
    PASSWORD_SALT_LENGTH
  )

  const derivedKey =
    await derivePasswordKey(
      password,
      salt
    )

  return [
    'scrypt',
    PASSWORD_COST,
    salt.toString('hex'),
    derivedKey.toString('hex'),
  ].join('$')
}

/* =========================
   VERIFY PASSWORD
========================= */

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  try {
    const parts = storedHash.split('$')

    if (parts.length !== 4) {
      return false
    }

    const [
      algorithm,
      cost,
      saltHex,
      keyHex,
    ] = parts

    if (
      algorithm !== 'scrypt' ||
      Number(cost) !== PASSWORD_COST ||
      !saltHex ||
      !keyHex
    ) {
      return false
    }

    if (
      !/^[a-f0-9]{32}$/i.test(saltHex) ||
      !/^[a-f0-9]{128}$/i.test(keyHex)
    ) {
      return false
    }

    const salt = Buffer.from(
      saltHex,
      'hex'
    )

    const originalKey = Buffer.from(
      keyHex,
      'hex'
    )

    if (
      salt.length !== PASSWORD_SALT_LENGTH ||
      originalKey.length !== PASSWORD_KEY_LENGTH
    ) {
      return false
    }

    const derivedKey =
      await derivePasswordKey(
        password,
        salt
      )

    return timingSafeEqual(
      derivedKey,
      originalKey
    )
  } catch {
    return false
  }
}

/* =========================
   CREATE SESSION TOKEN
========================= */

export function createSessionToken(): string {
  return randomBytes(32).toString('hex')
}

/* =========================
   HASH SESSION TOKEN
========================= */

export function hashSessionToken(
  token: string
): string {
  return createHash('sha256')
    .update(token, 'utf8')
    .digest('hex')
}

/* =========================
   ENCRYPTED VALUE TYPE
========================= */

export type EncryptedValue = {
  iv: string
  ciphertext: string
  tag: string
}

/* =========================
   ENCRYPT API KEY
========================= */

export function encryptApiKey(
  apiKey: string,
  userId: string,
  provider: ApiProvider
): EncryptedValue {
  const iv = randomBytes(12)

  const cipher = createCipheriv(
    'aes-256-gcm',
    config.encryptionSecret,
    iv,
    {
      authTagLength: 16,
    }
  )

  cipher.setAAD(
    Buffer.from(
      `${userId}:${provider}`,
      'utf8'
    )
  )

  const encrypted = Buffer.concat([
    cipher.update(apiKey, 'utf8'),
    cipher.final(),
  ])

  return {
    iv: iv.toString('hex'),

    ciphertext:
      encrypted.toString('hex'),

    tag:
      cipher.getAuthTag().toString('hex'),
  }
}

/* =========================
   DECRYPT API KEY
========================= */

export function decryptApiKey(
  encrypted: EncryptedValue,
  userId: string,
  provider: ApiProvider
): string {
  if (
    !/^[a-f0-9]{24}$/i.test(encrypted.iv) ||
    !/^[a-f0-9]{32}$/i.test(encrypted.tag) ||
    !/^(?:[a-f0-9]{2})+$/i.test(
      encrypted.ciphertext
    )
  ) {
    throw new Error(
      'Invalid encrypted API key data.'
    )
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    config.encryptionSecret,
    Buffer.from(encrypted.iv, 'hex'),
    {
      authTagLength: 16,
    }
  )

  decipher.setAAD(
    Buffer.from(
      `${userId}:${provider}`,
      'utf8'
    )
  )

  decipher.setAuthTag(
    Buffer.from(encrypted.tag, 'hex')
  )

  const decrypted = Buffer.concat([
    decipher.update(
      Buffer.from(
        encrypted.ciphertext,
        'hex'
      )
    ),
    decipher.final(),
  ])

  return decrypted.toString('utf8')
}