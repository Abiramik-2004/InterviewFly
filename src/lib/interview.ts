
import { completeChat } from './groq'

export type InterviewType = 'DSA' | 'System Design' | 'Behavioral'

export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export type Config = {
  type: InterviewType
  difficulty: Difficulty
  totalQuestions: number
}

export type Feedback = {
  score: number
  strengths: string[]
  improvements: string[]
  modelAnswer: string
}

export type Round = {
  question: string
  answer: string
  feedback: Feedback
}

export async function generateQuestion(
  config: Config,
  previous: string[]
): Promise<string> {
  const avoid = previous.length
    ? `Do not repeat or closely resemble these earlier questions:\n- ${previous.join('\n- ')}`
    : ''

  const text = await completeChat(
    [
      {
        role: 'system',
        content: `You are an interviewer running a ${config.difficulty} ${config.type} interview.
Ask exactly ONE question. Do not include hints, the answer, or any preamble.
${config.type === 'DSA' ? 'The question should be a self-contained coding problem with a short example input and output.' : ''}
${config.type === 'System Design' ? 'The question should be a realistic design prompt (e.g. "Design a URL shortener").' : ''}
${config.type === 'Behavioral' ? 'The question should ask about a past experience (the candidate will answer using the STAR method).' : ''}
Output only the question text.`,
      },
      {
        role: 'user',
        content: `Ask question ${previous.length + 1}. ${avoid}`,
      },
    ],
    { temperature: 0.9 }
  )

  return text.trim()
}

export async function evaluateAnswer(
  config: Config,
  question: string,
  answer: string
): Promise<Feedback> {
  const raw = await completeChat(
    [
      {
        role: 'system',
        content: `You are a strict but fair interviewer evaluating a candidate's answer in a ${config.difficulty} ${config.type} interview.
Respond ONLY with a JSON object in exactly this shape:
{
  "score": <integer 0-10>,
  "strengths": [<short strings>],
  "improvements": [<short strings>],
  "modelAnswer": "<a strong answer in markdown; use fenced code blocks for code>"
}
Scoring: 0-3 mostly wrong or empty, 4-6 partially correct, 7-8 good, 9-10 excellent.
If the answer is empty or irrelevant, give a low score and say so in "improvements".`,
      },
      {
        role: 'user',
        content: `Question:\n${question}\n\nCandidate's answer:\n${answer || '(no answer)'}`,
      },
    ],
    { json: true, temperature: 0.3 }
  )

  try {
    const p = JSON.parse(raw)

    return {
      score: Math.max(0, Math.min(10, Math.round(Number(p.score) || 0))),
      strengths: Array.isArray(p.strengths) ? p.strengths.map(String) : [],
      improvements: Array.isArray(p.improvements) ? p.improvements.map(String) : [],
      modelAnswer: String(p.modelAnswer ?? ''),
    }
  } catch {
    throw new Error(
      'The AI returned an unreadable evaluation. Please try submitting again.'
    )
  }
}
