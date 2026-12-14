
import type { Config, Round } from './interview'
import { INTERVIEW_TYPES } from './interviewTypes'
export type SessionRecord = {
  id: string
  date: string
  config: Config
  rounds: Round[]
  average: number
}

const KEY = 'interview-coach:sessions:v1'
export const MAX_SESSIONS = 200
const TYPES = INTERVIEW_TYPES
const LEVELS = ['Easy', 'Medium', 'Hard'] as const

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.slice(0, max) : ''

const textList = (v: unknown) =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === 'string')
        .slice(0, 20)
        .map((x) => x.slice(0, 1000))
    : []

export function sanitizeSession(raw: unknown): SessionRecord | null {
  if (!isObj(raw)) return null

  const id = text(raw.id, 100)
  const time = typeof raw.date === 'string' ? Date.parse(raw.date) : NaN

  if (!id || Number.isNaN(time)) return null

  const cfg = raw.config
  if (!isObj(cfg)) return null

  const type = TYPES.find((t) => t === cfg.type)
  const difficulty = LEVELS.find((l) => l === cfg.difficulty)

  if (!type || !difficulty) return null
  if (!Array.isArray(raw.rounds) || raw.rounds.length === 0 || raw.rounds.length > 50) return null

  const rounds: Round[] = []

  for (const r of raw.rounds) {
    if (!isObj(r) || !isObj(r.feedback)) return null

    const question = text(r.question, 5000)
    const score = Number(r.feedback.score)

    if (!question || !Number.isFinite(score)) return null

    rounds.push({
      question,
      topic: text(r.topic, 100) || 'General',
      answer: text(r.answer, 20000),
      feedback: {
        score: Math.max(0, Math.min(10, Math.round(score))),
        strengths: textList(r.feedback.strengths),
        improvements: textList(r.feedback.improvements),
        modelAnswer: text(r.feedback.modelAnswer, 20000),
      },
    })
  }

  const totalQuestions = Number(cfg.totalQuestions)

  const config: Config = {
    type,
    difficulty,
    totalQuestions:
      Number.isInteger(totalQuestions) && totalQuestions > 0 && totalQuestions <= 50
        ? totalQuestions
        : rounds.length,
    useResume: cfg.useResume === true,
  }

  return {
    id,
    date: new Date(time).toISOString(),
    config,
    rounds,
    average:
      rounds.reduce((sum, r) => sum + r.feedback.score, 0) / rounds.length,
  }
}

export function loadSessions(): SessionRecord[] {
  let raw: string | null = null

  try {
    raw = localStorage.getItem(KEY)

    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)

    if (!Array.isArray(parsed)) return []

    return parsed
      .map(sanitizeSession)
      .filter((s): s is SessionRecord => s !== null)
  } catch {
    try {
      if (raw) localStorage.setItem(KEY + ':corrupt', raw)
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

export function saveSession(config: Config, rounds: Round[]): boolean {
  if (!rounds.length) return true

  const average =
    rounds.reduce((sum, r) => sum + r.feedback.score, 0) / rounds.length

  const record: SessionRecord = {
    id: crypto.randomUUID?.() ?? String(Date.now()),
    date: new Date().toISOString(),
    config,
    rounds,
    average,
  }

  return write([record, ...loadSessions()].slice(0, MAX_SESSIONS))
}

export function deleteSession(id: string): SessionRecord[] {
  const next = loadSessions().filter((s) => s.id !== id)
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

export type ImportResult = {
  added: number
  skipped: number
  error?: string
}

export function importSessions(json: string): ImportResult {
  if (json.length > 10_000_000) {
    return { added: 0, skipped: 0, error: 'That file is too large.' }
  }

  let data: unknown

  try {
    data = JSON.parse(json)
  } catch {
    return { added: 0, skipped: 0, error: 'That file is not valid JSON.' }
  }

  const list = Array.isArray(data)
    ? data
    : isObj(data) && Array.isArray(data.sessions)
      ? data.sessions
      : null

  if (!list) {
    return {
      added: 0,
      skipped: 0,
      error: 'This does not look like an InterviewFly export.',
    }
  }

  const existing = loadSessions()
  const known = new Set(existing.map((s) => s.id))
  const fresh: SessionRecord[] = []
  let skipped = 0

  for (const item of list) {
    const clean = sanitizeSession(item)

    if (!clean || known.has(clean.id)) {
      skipped++
      continue
    }

    known.add(clean.id)
    fresh.push(clean)
  }

  if (fresh.length === 0) return { added: 0, skipped }

  const merged = [...fresh, ...existing]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, MAX_SESSIONS)

  if (!write(merged)) {
    return {
      added: 0,
      skipped,
      error: 'Could not save (browser storage is full or blocked).',
    }
  }

  return { added: fresh.length, skipped }
}
