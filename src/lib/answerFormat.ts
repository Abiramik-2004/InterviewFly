import type { InterviewType } from './interviewTypes'

// Questions that ask the candidate to produce code, a query, or an output.
const CODE_WORDS =
  /\b(write|implement|code|function|query|program|snippet|script|output|print|prints|predict|find the bug|fix)\b/i

const NO_CODE_TYPES: InterviewType[] = ['Behavioral', 'Personality', 'Critical Thinking', 'System Design']

/** True when the question itself calls for code, a query, or an example. */
export function questionWantsCode(type: InterviewType, question: string): boolean {
  if (NO_CODE_TYPES.includes(type)) return false
  return type === 'DSA' || CODE_WORDS.test(question)
}

/** Removes fenced code blocks and tidies the spacing. */
export function stripCodeBlocks(md: string): string {
  return md
    .replace(/```[\s\S]*?(```|$)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Keeps the ideal answer short and free of code unless the question asked for it. */
export function shapeAnswer(type: InterviewType, question: string, modelAnswer: string): string {
  const text = modelAnswer.trim()
  return questionWantsCode(type, question) ? text : stripCodeBlocks(text)
}

/** Verdict word for a 0-10 score. */
export function verdict(score: number): string {
  if (score >= 9) return 'Excellent'
  if (score >= 7) return 'Good answer'
  if (score >= 4) return 'Partly there'
  return 'Needs work'
}

/** Cleans a list of short points: trims, drops empties, keeps at most `max`. */
export function shortList(items: unknown, max = 3): string[] {
  if (!Array.isArray(items)) return []
  return items
    .map((x) => String(x).trim())
    .filter(Boolean)
    .slice(0, max)
}