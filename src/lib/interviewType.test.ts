import { describe, expect, it } from 'vitest'
import { INTERVIEW_TYPES, TYPE_INFO } from './interviewTypes'
import { PERSONAS } from './personas'

describe('interview types', () => {
  it('includes the technical subjects', () => {
    for (const t of ['Java', 'Python', 'JavaScript', 'SQL', 'CS Fundamentals', 'Critical Thinking', 'Personality']) {
      expect(INTERVIEW_TYPES).toContain(t)
    }
  })

  it('has complete settings for every type', () => {
    for (const type of INTERVIEW_TYPES) {
      const info = TYPE_INFO[type]
      expect(info.topics.length).toBeGreaterThanOrEqual(5)
      expect(new Set(info.topics).size).toBe(info.topics.length) // no duplicate topics
      expect(info.kindHint.length).toBeGreaterThan(20)
      expect(info.gradingHint.length).toBeGreaterThan(20)
      expect(info.placeholder.length).toBeGreaterThan(10)
      expect(PERSONAS[type].photo).toBeTruthy()
      expect(PERSONAS[type].role).toBeTruthy()
    }
  })
})