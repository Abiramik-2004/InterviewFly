
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./groq', () => ({ completeChat: vi.fn() }))

vi.mock('./resume', () => ({
  MAX_RESUME_CHARS: 8000,
  loadResume: () => 'Built a payments API in Go.',
}))

import { completeChat } from './groq'
import { evaluateAnswer, explainQuestion, generateQuestion, type Config } from './interview'

const mocked = vi.mocked(completeChat)

const config: Config = {
  type: 'DSA',
  difficulty: 'Easy',
  totalQuestions: 1,
}

beforeEach(() => mocked.mockReset())

describe('evaluateAnswer', () => {
  it('parses feedback and clamps an out-of-range score', async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        score: 14,
        strengths: ['good'],
        improvements: ['more tests'],
        modelAnswer: 'x',
      })
    )

    const fb = await evaluateAnswer(config, 'Q', 'A')

    expect(fb.score).toBe(10)
    expect(fb.strengths).toEqual(['good'])
  })

  it('treats a missing score as 0 and tolerates missing lists', async () => {
    mocked.mockResolvedValue(JSON.stringify({ modelAnswer: 'x' }))

    const fb = await evaluateAnswer(config, 'Q', '')

    expect(fb).toEqual({
      score: 0,
      strengths: [],
      improvements: [],
      modelAnswer: 'x',
    })
  })

  it('throws a friendly error when the AI returns invalid JSON', async () => {
    mocked.mockResolvedValue('Sorry, here is some text')

    await expect(
      evaluateAnswer(config, 'Q', 'A')
    ).rejects.toThrow(/unreadable evaluation/)
  })
})
describe('generateQuestion', () => {
  it('returns the question and a known topic', async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        question: 'Reverse a list.',
        topic: 'Linked Lists',
      })
    )

    expect(await generateQuestion(config, [])).toEqual({
      text: 'Reverse a list.',
      topic: 'Linked Lists',
    })
  })

  it('files an unknown topic under "Other"', async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        question: 'Q?',
        topic: 'Quantum',
      })
    )

    expect((await generateQuestion(config, [])).topic).toBe('Other')
  })

  it('rejects an empty question', async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        question: '  ',
        topic: 'Heaps',
      })
    )

    await expect(
      generateQuestion(config, [])
    ).rejects.toThrow(/unreadable question/)
  })

  it('only sends the resume when asked to, wrapped in tags', async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        question: 'Q?',
        topic: 'Heaps',
      })
    )

    await generateQuestion(config, [])

    expect(JSON.stringify(mocked.mock.calls[0][0]))
      .not.toContain('payments API')

    await generateQuestion({ ...config, useResume: true }, [])

    expect(JSON.stringify(mocked.mock.calls[1][0]))
      .toContain('<resume>')
  })
  it('explainQuestion removes code blocks for concept questions but keeps them for coding ones', async () => {
    mocked.mockResolvedValue('It is a contract.\n\n```java\ninterface A {}\n```')
    expect(await explainQuestion('Java', 'What is an interface?')).not.toContain('```')

    mocked.mockResolvedValue('Use a map.\n\n```python\nseen = {}\n```')
    expect(await explainQuestion('DSA', 'Two Sum: find two numbers that add up to a target.')).toContain('```python')
  })
  // NEW TEST 1: SQL question generation
  it('uses the SQL topic list and asks for a schema with sample rows', async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        question: 'Find the top customer.',
        topic: 'Joins',
      })
    )

    const q = await generateQuestion(
      { ...config, type: 'SQL' },
      []
    )

    expect(q.topic).toBe('Joins')

    expect(JSON.stringify(mocked.mock.calls[0][0]))
      .toContain('sample rows')

    // Invalid JavaScript topic should become Other
    mocked.mockResolvedValue(
      JSON.stringify({
        question: 'Explain closures.',
        topic: 'Joins',
      })
    )

    expect(
      (await generateQuestion(
        { ...config, type: 'JavaScript' },
        []
      )).topic
    ).toBe('Other')
  })

  // NEW TEST 2: Subject-specific grading
  it('tells the grader what to look for in this subject', async () => {
    mocked.mockResolvedValue(
      JSON.stringify({
        score: 5,
        modelAnswer: 'x',
      })
    )

    await evaluateAnswer(
      { ...config, type: 'SQL' },
      'Q',
      'A'
    )

    expect(JSON.stringify(mocked.mock.calls[0][0]))
      .toContain('NULL handling')
  })
})
