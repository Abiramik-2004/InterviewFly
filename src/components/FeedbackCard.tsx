import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import { verdict } from '../lib/answerFormat'
import type { Feedback } from '../lib/interview'

function tone(score: number) {
  if (score >= 7) return { ring: 'border-emerald-400 text-emerald-300' }
  if (score >= 4) return { ring: 'border-yellow-400 text-yellow-300' }
  return { ring: 'border-red-400 text-red-300' }
}

function PointList({ title, color, items }: { title: string; color: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="glass rounded-3xl p-5">
      <p className={`mb-2 text-xs uppercase tracking-wider ${color}`}>{title}</p>
      <ul className="list-disc space-y-1 pl-4 text-sm text-slate-200">
        {items.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </div>
  )
}

export default function FeedbackCard({ feedback, topic }: { feedback: Feedback; topic?: string }) {
  const { score, strengths, improvements, modelAnswer } = feedback

  return (
    <div className="space-y-4">
      <div className="glass flex items-center gap-5 rounded-3xl p-5">
        <div
          className={`grid h-20 w-20 shrink-0 place-items-center rounded-full border-4 text-2xl font-semibold ${tone(score).ring}`}
        >
          {score}
        </div>
        <div>
          <p className="text-lg font-semibold">{verdict(score)}</p>
          <p className="text-xs text-slate-400">
            Score {score}/10{topic ? ` · Topic: ${topic}` : ''}
          </p>
        </div>
      </div>

      {(strengths.length > 0 || improvements.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          <PointList title="What went well" color="text-emerald-300" items={strengths} />
          <PointList title="To improve" color="text-yellow-300" items={improvements} />
        </div>
      )}

      {modelAnswer && (
        <div className="glass rounded-3xl p-5">
          <p className="mb-2 text-xs uppercase tracking-wider text-emerald-300">Ideal answer</p>
          <div className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{modelAnswer}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  )
}