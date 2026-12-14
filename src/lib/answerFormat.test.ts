import { describe, expect, it } from 'vitest'
import { questionWantsCode, shapeAnswer, shortList, stripCodeBlocks, verdict } from './answerFormat'

describe('questionWantsCode', () => {
  it('is true for DSA and for questions that ask for code or output', () => {
    expect(questionWantsCode('DSA', 'Find the longest substring.')).toBe(true)
    expect(questionWantsCode('SQL', 'Write a query to list top customers.')).toBe(true)
    expect(questionWantsCode('Java', 'What does this snippet print?')).toBe(true)
  })

  it('is false for plain concept questions', () => {
    expect(questionWantsCode('Java', 'Explain the difference between an interface and an abstract class.')).toBe(false)
    expect(questionWantsCode('Behavioral', 'Tell me about a conflict with a teammate.')).toBe(false)
  })
    it('never wants code for thinking, personality and design questions', () => {
    expect(questionWantsCode('Critical Thinking', 'How would you fix a falling sales trend?')).toBe(false)
    expect(questionWantsCode('Personality', 'Tell me about yourself.')).toBe(false)
    expect(questionWantsCode('System Design', 'Design a URL shortener.')).toBe(false)
  })
})

describe('shapeAnswer', () => {
  const withCode = 'An interface defines a contract.\n\n```java\ninterface A {}\n```\n\nA class can implement many.'

  it('removes code blocks when the question does not ask for code', () => {
    const out = shapeAnswer('Java', 'Explain interfaces.', withCode)
    expect(out).not.toContain('```')
    expect(out).toContain('A class can implement many.')
  })

  it('keeps code when the question asks for it', () => {
    expect(shapeAnswer('Java', 'Write an interface for a shape.', withCode)).toContain('```java')
  })

  it('removes an unfinished code block too', () => {
    expect(stripCodeBlocks('Text\n```js\nconst a = 1')).toBe('Text')
  })
})

describe('shortList and verdict', () => {
  it('keeps at most three non-empty points', () => {
    expect(shortList([' a ', '', 'b', 'c', 'd'])).toEqual(['a', 'b', 'c'])
    expect(shortList('nope')).toEqual([])
  })

  it('names the score range', () => {
    expect([9, 7, 4, 2].map(verdict)).toEqual(['Excellent', 'Good answer', 'Partly there', 'Needs work'])
  })
})