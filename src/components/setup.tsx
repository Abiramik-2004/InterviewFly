
import { useState } from 'react'
import type { Config, Difficulty } from '../lib/interview'
import { INTERVIEW_TYPES, type InterviewType } from '../lib/interviewTypes'
import { loadResume } from '../lib/resume'
import PhotoSlot from './PhotoSlot'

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
          ? 'pill-active'
          : 'btn-glass'
      }`}
    >
      {children}
    </button>
  )
}

export default function Setup({ onStart }: { onStart: (c: Config) => void }) {
  const [type, setType] = useState<InterviewType>('DSA')
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium')
  const [totalQuestions, setTotal] = useState(3)
  const [hasResume] = useState(() => loadResume().trim().length > 0)
  const [useResume, setUseResume] = useState(hasResume)

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 grid lg:grid-cols-2 gap-10 items-center">
      <div className="space-y-6 lg:col-span-2 text-center max-w-2xl mx-auto">
        <span className="glass inline-block !rounded-full px-4 py-1 text-xs text-green-300">
          AI-powered mock interviews
        </span>
        <h1 className="text-5xl md:text-6xl font-semibold tracking-tight text-gradient">
          Practise like it's the real thing
        </h1>
        <p className="text-slate-300/80">
          Answer by text or voice, get instant scoring and a model answer for every question.
        </p>
      </div>

      <PhotoSlot
        name="hero-candidate"
        alt="Confident candidate preparing for an interview"
        hint="Professional photo: smiling candidate at a laptop, soft natural light"
        className="hidden lg:block h-[520px]"
      />

    <div className="glass-strong p-8 space-y-6">
      <h2 className="text-2xl font-bold">Start a mock interview</h2>

      <section className="space-y-2">
        <p className="text-slate-300/80 text-sm">Interview type</p>
        <div className="flex gap-2 flex-wrap">
          {INTERVIEW_TYPES.map((t) => (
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
        <p className="text-slate-300/80 text-sm">Difficulty</p>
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
        <p className="text-slate-300/80 text-sm">Number of questions</p>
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

      <section className="space-y-1">
        <label className={`flex items-center gap-2 ${hasResume ? '' : 'opacity-50'}`}>
          <input
            type="checkbox"
            checked={useResume && hasResume}
            disabled={!hasResume}
            onChange={(e) => setUseResume(e.target.checked)}
          />
          Personalize with my resume
        </label>

        <p className="text-xs text-slate-500">
          {hasResume
            ? 'Your resume text will be sent to Groq to generate tailored questions.'
            : 'Add your resume in the Resume tab to enable this.'}
        </p>
      </section>

      <button
        onClick={() =>
          onStart({
            type,
            difficulty,
            totalQuestions,
            useResume: useResume && hasResume,
          })
        }
        className="w-full btn-primary py-3 text-base"
      >
        Start interview
      </button>
    </div>
    </div>
  )
}
