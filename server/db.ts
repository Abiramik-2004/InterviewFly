import { createClient } from '@libsql/client'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

import { config } from './config.js'

if (config.databaseUrl.startsWith('file:')) {
  mkdirSync(path.resolve('data'), { recursive: true })
}

export const db = createClient({
  url: config.databaseUrl,
  authToken: config.databaseAuthToken,
})

export async function initializeDatabase(): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `)

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id
    ON sessions(user_id)
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS api_keys (
      user_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      iv TEXT NOT NULL,
      ciphertext TEXT NOT NULL,
      tag TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, provider),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `)

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_sessions_expiry
    ON sessions(expires_at)
  `)

  await db.execute('PRAGMA foreign_keys = ON')
}