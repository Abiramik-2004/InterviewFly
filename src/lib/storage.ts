
import type { Config, Round } from './interview'

export type SessionRecord = {
  id: string
  date: string
  config: Config
  rounds: Round[]
  average: number
}

const KEY = 'interview-coach:sessions:v1'
const MAX_SESSIONS = 200

function isValid(s: any): s is SessionRecord {
  return (
    s &&
    typeof s.id === 'string' &&
    typeof s.date === 'string' &&
    s.config &&
    Array.isArray(s.rounds) &&
    s.rounds.every(
      (r: any) =>
        r &&
        typeof r.question === 'string' &&
        r.feedback &&
        typeof r.feedback.score === 'number'
    )
  )
}

export function loadSessions(): SessionRecord[] {
  let raw: string | null = null

  try {
    raw = localStorage.getItem(KEY)

    if (!raw) return []

    const parsed = JSON.parse(raw)

    return Array.isArray(parsed) ? parsed.filter(isValid) : []
  } catch {
    try {
      if (raw) {
        localStorage.setItem(KEY + ':corrupt', raw)
      }
    } catch {
      /* ignore */
    }

    return []
  }
}

function write(list: SessionRecord[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

export function saveSession(
  config: Config,
  rounds: Round[]
): boolean {
  if (!rounds.length) return true

  const average =
    rounds.reduce(
      (sum, r) => sum + r.feedback.score,
      0
    ) / rounds.length

  const record: SessionRecord = {
    id: crypto.randomUUID?.() ?? String(Date.now()),
    date: new Date().toISOString(),
    config,
    rounds,
    average,
  }

  return write(
    [record, ...loadSessions()].slice(0, MAX_SESSIONS)
  )
}

export function deleteSession(id: string): SessionRecord[] {
  const next = loadSessions().filter(
    (s) => s.id !== id
  )

  write(next)

  return next
}

export function clearSessions(): SessionRecord[] {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }

  return []
}
