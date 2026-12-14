
import { beforeEach, describe, expect, it } from 'vitest'
import {
  MAX_SESSIONS,
  clearSessions,
  deleteSession,
  importSessions,
  loadSessions,
  sanitizeSession,
  saveSession,
} from './storage'
import type { Config, Round } from './interview'

const config: Config = { type: 'DSA', difficulty: 'Medium', totalQuestions: 1 }

const rounds = (score = 7): Round[] => [
  {
    question: 'Two sum?',
    topic: 'Hash Maps',
    answer: 'Use a map',
    feedback: {
      score,
      strengths: ['clear'],
      improvements: ['edge cases'],
      modelAnswer: 'code',
    },
  },
]

const valid = (id: string, date = '2026-01-01T00:00:00.000Z') => ({
  id,
  date,
  config,
  rounds: rounds(),
  average: 7,
})

beforeEach(() => localStorage.clear())

describe('saving and loading', () => {
  it('saves newest first and computes the average', () => {
    expect(saveSession(config, rounds(4))).toBe(true)
    expect(saveSession(config, rounds(8))).toBe(true)

    const list = loadSessions()

    expect(list).toHaveLength(2)
    expect(list[0].average).toBe(8)
  })

  it('deletes one session and clears all', () => {
    saveSession(config, rounds())
    saveSession(config, rounds())

    const [first] = loadSessions()

    expect(deleteSession(first.id)).toHaveLength(1)
    expect(clearSessions()).toEqual([])
    expect(loadSessions()).toEqual([])
  })

  it('caps history at the maximum', () => {
    for (let i = 0; i < MAX_SESSIONS + 5; i++) {
      saveSession(config, rounds())
    }

    expect(loadSessions()).toHaveLength(MAX_SESSIONS)
  })

  it('keeps a backup copy when stored data is corrupted', () => {
    localStorage.setItem('interview-coach:sessions:v1', '{not json')

    expect(loadSessions()).toEqual([])
    expect(
      localStorage.getItem('interview-coach:sessions:v1:corrupt')
    ).toBe('{not json')
  })

  it('still loads old sessions that have no topic', () => {
    const old = valid('old')

    delete (old.rounds[0] as Partial<Round>).topic

    localStorage.setItem(
      'interview-coach:sessions:v1',
      JSON.stringify([old])
    )

    expect(loadSessions()[0].rounds[0].topic).toBe('General')
  })
})

describe('sanitizeSession', () => {
  it('rejects malformed data', () => {
    expect(sanitizeSession(null)).toBeNull()
    expect(sanitizeSession({})).toBeNull()
    expect(sanitizeSession({ ...valid('a'), date: 'yesterday' })).toBeNull()

    expect(
      sanitizeSession({
        ...valid('a'),
        config: { type: 'Evil', difficulty: 'Easy' },
      })
    ).toBeNull()

    expect(sanitizeSession({ ...valid('a'), rounds: [] })).toBeNull()
  })

  it('clamps scores and recomputes the average instead of trusting the file', () => {
    const s = sanitizeSession({
      ...valid('a'),
      average: 999,
      rounds: rounds(42),
    })

    expect(s?.rounds[0].feedback.score).toBe(10)
    expect(s?.average).toBe(10)
  })

  it('drops unexpected properties', () => {
    const s = sanitizeSession({
      ...valid('a'),
      evil: '<script>',
    }) as Record<string, unknown>

    expect(s.evil).toBeUndefined()
  })

  // NEW TEST: Supports the additional interview types
  it('accepts the newer interview types and rejects unknown ones', () => {
    for (const type of [
      'Java',
      'Python',
      'JavaScript',
      'SQL',
      'CS Fundamentals',
    ]) {
      expect(
        sanitizeSession({
          ...valid('a'),
          config: { ...config, type },
        })?.config.type
      ).toBe(type)
    }

    expect(
      sanitizeSession({
        ...valid('a'),
        config: { ...config, type: 'Cooking' },
      })
    ).toBeNull()
  })
})

describe('importSessions', () => {
  it('imports valid sessions and skips duplicates and junk', () => {
    saveSession(config, rounds())

    const existing = loadSessions()[0]

    const file = JSON.stringify([
      existing,
      valid('new-1'),
      { nonsense: true },
    ])

    expect(importSessions(file)).toEqual({
      added: 1,
      skipped: 2,
    })

    expect(loadSessions()).toHaveLength(2)
  })

  it('accepts an object with a sessions array', () => {
    expect(
      importSessions(JSON.stringify({ sessions: [valid('x')] })).added
    ).toBe(1)
  })

  it('keeps the list sorted newest first', () => {
    importSessions(
      JSON.stringify([
        valid('old', '2020-01-01T00:00:00Z'),
        valid('new', '2026-06-01T00:00:00Z'),
      ])
    )

    expect(loadSessions().map((s) => s.id)).toEqual(['new', 'old'])
  })

  it('reports errors for bad files', () => {
    expect(importSessions('not json').error).toMatch(/valid JSON/)
    expect(importSessions('{"hello": 1}').error).toMatch(
      /does not look like/
    )
  })
})
