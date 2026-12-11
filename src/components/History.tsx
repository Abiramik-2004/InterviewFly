
import { useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'

import {
  clearSessions,
  deleteSession,
  loadSessions,
  type SessionRecord,
} from '../lib/storage'

import { topicStats } from '../lib/stats'
import type { InterviewType } from '../lib/interview'
import ImportButton from './ImportButton'

const FILTERS: ('All' | InterviewType)[] = [
  'All',
  'DSA',
  'System Design',
  'Behavioral',
]

const scoreText = (s: number) =>
  s >= 7
    ? 'text-green-400'
    : s >= 4
      ? 'text-yellow-400'
      : 'text-red-400'

const scoreBar = (s: number) =>
  s >= 7
    ? 'bg-green-500'
    : s >= 4
      ? 'bg-yellow-500'
      : 'bg-red-500'

function TrendChart({
  sessions,
}: {
  sessions: SessionRecord[]
}) {
  const pts = [...sessions].reverse().slice(-20)

  const W = 600
  const H = 170
  const P = 28

  const x = (i: number) =>
    pts.length === 1
      ? W / 2
      : P + (i * (W - 2 * P)) / (pts.length - 1)

  const y = (v: number) =>
    H - P - (v / 10) * (H - 2 * P)

  const line = pts
    .map((s, i) => `${x(i)},${y(s.average)}`)
    .join(' ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {[0, 5, 10].map((g) => (
        <g key={g}>
          <line
            x1={P}
            x2={W - P}
            y1={y(g)}
            y2={y(g)}
            stroke="#334155"
            strokeDasharray="4 4"
          />
          <text
            x={P - 6}
            y={y(g) + 4}
            textAnchor="end"
            fontSize="11"
            fill="#94a3b8"
          >
            {g}
          </text>
        </g>
      ))}

      {pts.length > 1 && (
        <polyline
          points={line}
          fill="none"
          stroke="#60a5fa"
          strokeWidth="2"
        />
      )}

      {pts.map((s, i) => (
        <circle
          key={s.id}
          cx={x(i)}
          cy={y(s.average)}
          r="4"
          fill="#60a5fa"
        >
          <title>
            {`${new Date(s.date).toLocaleDateString()} · ${s.average.toFixed(1)}/10`}
          </title>
        </circle>
      ))}
    </svg>
  )
}

function exportJson(sessions: SessionRecord[]) {
  const blob = new Blob(
    [JSON.stringify(sessions, null, 2)],
    { type: 'application/json' }
  )

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')

  a.href = url
  a.download = 'interview-history.json'
  a.click()

  URL.revokeObjectURL(url)
}

export default function History() {
  const [sessions, setSessions] = useState<SessionRecord[]>(
    () => loadSessions()
  )

  const [filter, setFilter] = useState<
    'All' | InterviewType
  >('All')

  const shown = useMemo(
    () =>
      filter === 'All'
        ? sessions
        : sessions.filter(
            (s) => s.config.type === filter
          ),
    [sessions, filter]
  )

  const topics = useMemo(
    () => topicStats(shown),
    [shown]
  )

  const answerCount = shown.reduce(
    (n, s) => n + s.rounds.length,
    0
  )

  const overall = shown.length
    ? shown.reduce((sum, s) => sum + s.average, 0) /
      shown.length
    : 0

  if (sessions.length === 0) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-slate-400 mt-16">
        <p className="text-lg">No interviews yet.</p>

        <p className="text-sm mt-1">
          Finish a mock interview and it will show up here.
        </p>

        <p className="text-sm mt-4">
          <ImportButton onDone={() => setSessions(loadSessions())} />
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">
          Your progress
        </h2>

        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-lg text-sm border ${
                filter === f
                  ? 'bg-blue-600 border-blue-500'
                  : 'bg-slate-800 border-slate-700 hover:border-slate-500'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="text-slate-400">
          No {filter} interviews yet.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-800 rounded-xl p-3">
              <p className="text-2xl font-bold">
                {shown.length}
              </p>
              <p className="text-xs text-slate-400">
                Interviews
              </p>
            </div>

            <div className="bg-slate-800 rounded-xl p-3">
              <p className="text-2xl font-bold">
                {answerCount}
              </p>
              <p className="text-xs text-slate-400">
                Answers
              </p>
            </div>

            <div className="bg-slate-800 rounded-xl p-3">
              <p className={`text-2xl font-bold ${scoreText(overall)}`}>
                {overall.toFixed(1)}
              </p>
              <p className="text-xs text-slate-400">
                Average score
              </p>
            </div>
          </div>

          <section className="bg-slate-800 rounded-xl p-4">
            <p className="font-semibold mb-2">
              Score trend (last 20 interviews)
            </p>

            <TrendChart sessions={shown} />
          </section>

          <section className="bg-slate-800 rounded-xl p-4 space-y-3">
            <div>
              <p className="font-semibold">
                Topics, weakest first
              </p>

              <p className="text-xs text-slate-400">
                Scores are AI-graded, and topics with only
                1–2 answers are noisy. Look for patterns
                over several sessions.
              </p>
            </div>

            {topics.map((t) => (
              <div key={t.topic} className="text-sm">
                <div className="flex justify-between mb-1">
                  <span>{t.topic}</span>

                  <span className="text-slate-400">
                    {t.avg.toFixed(1)}/10 · {t.count} answer
                    {t.count === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="h-2 bg-slate-700 rounded">
                  <div
                    className={`h-2 rounded ${scoreBar(t.avg)}`}
                    style={{ width: `${t.avg * 10}%` }}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-2">
            <p className="font-semibold">
              Past interviews
            </p>

            {shown.map((s) => (
              <details
                key={s.id}
                className="bg-slate-800 rounded-xl p-4"
              >
                <summary className="cursor-pointer flex justify-between gap-4">
                  <span>
                    {new Date(s.date).toLocaleString()} ·
                    {` ${s.config.type} · ${s.config.difficulty}`}
                  </span>

                  <span className={`font-bold ${scoreText(s.average)}`}>
                    {s.average.toFixed(1)}/10
                  </span>
                </summary>

                <div className="mt-4 space-y-5">
                  {s.rounds.map((r, i) => (
                    <div
                      key={i}
                      className="space-y-2 border-t border-slate-700 pt-4"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">
                          Q{i + 1} · {r.topic || 'General'}
                        </span>

                        <span className={`font-bold ${scoreText(r.feedback.score)}`}>
                          {r.feedback.score}/10
                        </span>
                      </div>

                      <div className="prose prose-invert prose-sm max-w-none">
                        <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                          {r.question}
                        </ReactMarkdown>
                      </div>

                      <p className="text-xs text-slate-400">
                        Your answer
                      </p>

                      <p className="text-sm whitespace-pre-wrap bg-slate-900 rounded-lg p-3">
                        {r.answer || '(no answer)'}
                      </p>

                      <ul className="list-disc ml-5 text-sm text-yellow-300">
                        {r.feedback.improvements.map((x, j) => (
                          <li key={j}>{x}</li>
                        ))}
                      </ul>

                      <details>
                        <summary className="cursor-pointer text-sm text-slate-300">
                          Model answer
                        </summary>

                        <div className="prose prose-invert prose-sm max-w-none mt-2">
                          <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                            {r.feedback.modelAnswer}
                          </ReactMarkdown>
                        </div>
                      </details>
                    </div>
                  ))}

                  <button
                    onClick={() => setSessions(deleteSession(s.id))}
                    className="text-sm text-red-400 hover:text-red-300"
                  >
                    Delete this interview
                  </button>
                </div>
              </details>
            ))}
          </section>
        </>
      )}

      <div className="flex gap-4 flex-wrap text-sm pt-2">
        <button
          onClick={() => exportJson(sessions)}
          className="text-slate-400 hover:text-white"
        >
          Export all as JSON
        </button>

        <ImportButton onDone={() => setSessions(loadSessions())} />

        <button
          onClick={() => {
            if (
              window.confirm(
                'Delete ALL saved interviews? This cannot be undone.'
              )
            ) {
              setSessions(clearSessions())
            }
          }}
          className="text-red-400 hover:text-red-300"
        >
          Delete all history
        </button>
      </div>
    </div>
  )
}
