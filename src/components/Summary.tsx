import type { Round } from '../lib/interview'

const scoreText = (s: number) =>
  s >= 7 ? 'text-green-400' : s >= 4 ? 'text-yellow-400' : 'text-red-400'

type Props = {
  rounds: Round[]
  onRestart: () => void
}

export default function Summary({ rounds, onRestart }: Props) {
  const avg = rounds.length
    ? rounds.reduce((sum, r) => sum + r.feedback.score, 0) / rounds.length
    : 0

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-5">
      <h2 className="text-2xl font-bold">Interview complete</h2>

      <p className="text-lg">
        Average score:{' '}
        <span className={`font-bold ${scoreText(avg)}`}>{avg.toFixed(1)}/10</span>
      </p>

      <div className="space-y-3">
        {rounds.map((r, i) => (
          <div key={i} className="bg-slate-800 rounded-xl p-4">
            <div className="flex justify-between gap-4">
              <p className="font-semibold">
                Q{i + 1}{' '}
                <span className="text-xs text-slate-400 font-normal">· {r.topic}</span>
              </p>
              <p className={`font-bold ${scoreText(r.feedback.score)}`}>
                {r.feedback.score}/10
              </p>
            </div>
            <p className="text-sm text-slate-300 mt-1 whitespace-pre-wrap line-clamp-3">
              {r.question}
            </p>
          </div>
        ))}
      </div>

      <p className="text-sm text-slate-400">
        This interview was saved automatically. Open the History tab to review your
        answers and feedback in detail.
      </p>

      <button
        onClick={onRestart}
        className="bg-blue-600 hover:bg-blue-500 px-5 py-2 rounded-lg"
      >
        New interview
      </button>
    </div>
  )
}