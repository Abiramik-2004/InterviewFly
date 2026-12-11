
import type { Round } from '../lib/interview'

export default function Summary({
  rounds,
  onRestart,
}: {
  rounds: Round[]
  onRestart: () => void
}) {
  const avg =
    rounds.reduce((sum, r) => sum + r.feedback.score, 0) /
    (rounds.length || 1)

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-5">
      <div>
        <h2 className="text-2xl font-bold">Interview complete!</h2>
        <p className="text-slate-400 mt-1">
          Here is your interview performance.
        </p>
      </div>

      <div className="bg-slate-800 rounded-xl p-5">
        <p className="text-slate-400 text-sm">Average score</p>
        <p className="text-4xl font-bold mt-2">
          {avg.toFixed(1)}
          <span className="text-lg text-slate-400">/10</span>
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Question results</h3>

        {rounds.map((r, i) => (
          <div key={i} className="bg-slate-800 rounded-xl p-4">
            <div className="flex justify-between gap-4">
              <p className="font-semibold">Question {i + 1}</p>
              <p className="font-bold">{r.feedback.score}/10</p>
            </div>

            <p className="text-sm text-slate-300 mt-2 whitespace-pre-wrap">
              {r.question}
            </p>
          </div>
        ))}
      </div>

      <button
        onClick={onRestart}
        className="bg-blue-600 hover:bg-blue-500 px-5 py-3 rounded-lg font-semibold"
      >
        New Interview
      </button>
    </div>
  )
}
