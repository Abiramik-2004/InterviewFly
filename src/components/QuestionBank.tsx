import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import { explainQuestion } from '../lib/interview'
import { INTERVIEW_TYPES, type InterviewType } from '../lib/interviewTypes'
import { QUESTION_BANK } from '../lib/questionBank'

export default function QuestionBank() {
  const [section, setSection] = useState<InterviewType>('DSA')
  const [query, setQuery] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const all = QUESTION_BANK[section]
  const q = query.trim().toLowerCase()
  const shown = q ? all.filter((x) => x.toLowerCase().includes(q)) : all

  async function toggle(question: string) {
    const key = `${section}:${question}`
    if (answers[key]) {
      setOpen((o) => ({ ...o, [key]: !o[key] }))
      return
    }
    if (loading) return
    setLoading(key)
    setErrors((e) => ({ ...e, [key]: '' }))
    try {
      const text = await explainQuestion(section, question)
      setAnswers((a) => ({ ...a, [key]: text }))
      setOpen((o) => ({ ...o, [key]: true }))
    } catch (e) {
      setErrors((er) => ({ ...er, [key]: (e as Error).message }))
    } finally {
      setLoading('')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-6 pt-8 pb-16 space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Question bank</h2>
        <p className="mt-1 text-sm text-slate-400">
          Commonly asked interview questions by subject. Tap “Show answer” for a short answer. AI answers can
          contain mistakes, so double-check anything important.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {INTERVIEW_TYPES.map((t) => (
          <button
            key={t}
            onClick={() => { setSection(t); setQuery('') }}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              section === t
                ? 'border-emerald-300/50 bg-emerald-400/20 text-white'
                : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/30 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${section} questions…`}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm outline-none focus:border-emerald-300/60"
        />
        <span className="shrink-0 text-xs text-slate-400">
          {shown.length} question{shown.length === 1 ? '' : 's'}
        </span>
      </div>

      {shown.length === 0 && <p className="text-sm text-slate-400">No questions match your search.</p>}

      <ol className="space-y-3">
        {shown.map((question) => {
          const key = `${section}:${question}`
          const number = all.indexOf(question) + 1
          return (
            <li key={key} className="glass rounded-2xl p-4">
              <div className="flex gap-3">
                <span className="w-6 shrink-0 pt-0.5 text-sm text-emerald-300">{number}</span>
                <div className="flex-1 space-y-3">
                  <p>{question}</p>

                  <button
                    onClick={() => toggle(question)}
                    disabled={loading !== '' && loading !== key}
                    className="text-sm text-emerald-300 hover:text-emerald-200 disabled:opacity-40"
                  >
                    {loading === key ? 'Getting answer…' : open[key] ? 'Hide answer' : 'Show answer'}
                  </button>

                  {errors[key] && <p className="text-sm text-red-400">{errors[key]}</p>}

                  {open[key] && answers[key] && (
                    <div className="prose prose-invert prose-sm max-w-none rounded-xl bg-black/20 p-4">
                      <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{answers[key]}</ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}