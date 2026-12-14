import { describe, expect, it } from 'vitest'
import { INTERVIEW_TYPES } from './interviewTypes'
import { QUESTION_BANK } from './questionBank'

describe('question bank', () => {
  it('has a healthy list of questions for every section', () => {
    for (const type of INTERVIEW_TYPES) {
      const list = QUESTION_BANK[type]
      expect(list.length).toBeGreaterThanOrEqual(8)
      expect(list.every((q) => q.trim().length > 10)).toBe(true)
    }
  })

  it('has no duplicate questions in any section', () => {
    for (const type of INTERVIEW_TYPES) {
      const seen = new Set<string>()
      const duplicates: string[] = []
      for (const q of QUESTION_BANK[type]) {
        if (seen.has(q)) duplicates.push(q)
        seen.add(q)
      }
      // The failure message shows the section and the exact repeated questions
      expect({ type, duplicates }).toEqual({ type, duplicates: [] })
    }
  })
})