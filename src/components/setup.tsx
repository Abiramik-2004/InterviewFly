
import { useState } from 'react'
import type { Config, Difficulty, InterviewType } from '../lib/interview'

const TYPES: InterviewType[] = ['DSA', 'System Design', 'Behavioral']
const LEVELS: Difficulty[] = ['Easy', 'Medium', 'Hard']

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg border ${
        active
          ? 'bg-blue-600 border-blue-500 text-white'
          : 'bg-slate-800 border-slate-700 hover:border-slate-500 text-slate-300'
      }`}
    >
      {children}
    </button>
  )
}

export default function Setup({
  onStart,
}: {
  onStart: (c: Config) => void
}) {
  const [type, setType] = useState<InterviewType>('DSA')
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium')
  const [totalQuestions, setTotal] = useState(3)

  return (
    <div className="max-w-xl mx-auto p-6 space-y-6">

      <div>
        <h2 className="text-2xl font-bold">Start a Mock Interview</h2>
        <p className="text-slate-400 text-sm mt-1">
          Customize your interview and test your skills.
        </p>
      </div>

      <section className="space-y-2">
        <p className="text-slate-400 text-sm">Interview Type</p>

        <div className="flex gap-2 flex-wrap">
          {TYPES.map((t) => (
            <Pill
              key={t}
              active={type === t}
              onClick={() => setType(t)}
            >
              {t}
            </Pill>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <p className="text-slate-400 text-sm">Difficulty</p>

        <div className="flex gap-2">
          {LEVELS.map((l) => (
            <Pill
              key={l}
              active={difficulty === l}
              onClick={() => setDifficulty(l)}
            >
              {l}
            </Pill>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <p className="text-slate-400 text-sm">Number of Questions</p>

        <div className="flex gap-2">
          {[1, 3, 5].map((n) => (
            <Pill
              key={n}
              active={totalQuestions === n}
              onClick={() => setTotal(n)}
            >
              {n}
            </Pill>
          ))}
        </div>
      </section>

      <button
        onClick={() => onStart({ type, difficulty, totalQuestions })}
        className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-lg font-semibold transition-colors"
      >
        Start Interview
      </button>

    </div>
  )
}
