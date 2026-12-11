
import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'

import {
  evaluateAnswer,
  generateQuestion,
  type Config,
  type Feedback,
  type Round,
} from '../lib/interview'

import { useDeepgramRecognition } from '../hooks/useDeepgramRecognition'
import { speak, stopSpeaking } from '../lib/speech'

type Props = {
  config: Config
  onFinish: (rounds: Round[]) => void
  onQuit: () => void
}

export default function Session({ config, onFinish, onQuit }: Props) {
  const [rounds, setRounds] = useState<Round[]>([])
  const [question, setQuestion] = useState('')
  const [topic, setTopic] = useState('')
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [loading, setLoading] = useState<'' | 'question' | 'evaluating'>('')
  const [error, setError] = useState('')
  const [voiceOut, setVoiceOut] = useState(true)
  const [autoListen, setAutoListen] = useState(true)
  const [speaking, setSpeaking] = useState(false)

  const started = useRef(false)

  const number = rounds.length + 1

  const appendAnswer = useCallback((text: string) => {
    setAnswer((prev) => (prev ? prev.trimEnd() + ' ' : '') + text)
  }, [])

  const mic = useDeepgramRecognition({
    onFinal: appendAnswer,
    silenceMs: 6000,
  })

  async function loadQuestion(previous: string[]) {
    setLoading('question')
    setError('')

    try {
      const q = await generateQuestion(config, previous)

      setQuestion(q.text)
      setTopic(q.topic)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading('')
    }
  }

  // Guard against React StrictMode running effects twice in dev
  useEffect(() => {
    if (started.current) return

    started.current = true
    loadQuestion([])
  }, [])

  // Read each new question aloud, then optionally start the mic
  useEffect(() => {
    if (!question || !voiceOut) return

    setSpeaking(true)

    speak(question, () => {
      setSpeaking(false)

      if (autoListen && mic.supported) {
        mic.start()
      }
    })

    return () => {
      stopSpeaking()
      setSpeaking(false)
    }
  }, [question])

  function toggleMic() {
    if (mic.listening) {
      mic.stop()
    } else {
      stopSpeaking()
      setSpeaking(false)
      mic.start()
    }
  }

  function replay() {
    mic.stop()
    setSpeaking(true)

    speak(question, () => {
      setSpeaking(false)
    })
  }

  async function submit() {
    mic.stop()
    stopSpeaking()
    setSpeaking(false)
    setLoading('evaluating')
    setError('')

    try {
      setFeedback(
        await evaluateAnswer(config, question, answer.trim())
      )
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading('')
    }
  }

  async function next() {
    if (!feedback) return

    const updated = [
      ...rounds,
      {
        question,
        topic,
        answer: answer.trim(),
        feedback,
      },
    ]

    setRounds(updated)

    if (updated.length >= config.totalQuestions) {
      onFinish(updated)
      return
    }

    setAnswer('')
    setFeedback(null)
    setQuestion('')
    setTopic('')

    await loadQuestion(updated.map((r) => r.question))
  }

  function quit() {
    mic.stop()
    stopSpeaking()
    onQuit()
  }

  const placeholder =
    config.type === 'DSA'
      ? 'Explain your approach, then write your code and its time/space complexity...'
      : config.type === 'Behavioral'
      ? 'Use the STAR method: Situation, Task, Action, Result...'
      : 'Cover requirements, components, data model, scaling, and trade-offs...'

  const inputLocked = !!feedback || loading !== '' || !question

  // Ctrl+Enter submits your answer, Ctrl+M toggles the mic
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || feedback || loading !== '' || !question) return

      if (e.key === 'Enter' && answer.trim()) {
        e.preventDefault()
        submit()
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault()
        toggleMic()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-5">
      <div className="flex justify-between items-center text-sm text-slate-400">
        <span>
          {config.type} · {config.difficulty} · Question{' '}
          {Math.min(number, config.totalQuestions)} of {config.totalQuestions}
        </span>

        <button onClick={quit} className="hover:text-white">
          Quit
        </button>
      </div>

      <div className="bg-slate-800 rounded-xl p-4 min-h-[5rem]">
        {loading === 'question' ? (
          <p className="text-slate-400">
            Interviewer is thinking…
          </p>
        ) : (
          <>
            {speaking && (
              <p className="text-xs text-blue-400 mb-2">
                🔊 Interviewer is speaking…
              </p>
            )}

            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                {question}
              </ReactMarkdown>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={voiceOut}
            onChange={(e) => {
              setVoiceOut(e.target.checked)

              if (!e.target.checked) {
                stopSpeaking()
                setSpeaking(false)
              }
            }}
          />
          Read questions aloud
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={autoListen}
            onChange={(e) => setAutoListen(e.target.checked)}
            disabled={!mic.supported}
          />
          Start mic after question
        </label>

        <button
          onClick={replay}
          disabled={!question || loading !== ''}
          className="hover:text-white disabled:opacity-40"
        >
          🔊 Replay question
        </button>
      </div>

      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={inputLocked}
        rows={10}
        placeholder={placeholder}
        className="w-full bg-slate-800 rounded-lg p-3 font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
      />

      <div className="flex items-center gap-3 min-h-[2.5rem]">
        {mic.supported ? (
          <button
            onClick={toggleMic}
            disabled={inputLocked}
            className={`px-4 py-2 rounded-lg disabled:opacity-40 ${
              mic.listening
                ? 'bg-red-600 hover:bg-red-500'
                : 'bg-slate-700 hover:bg-slate-600'
            }`}
          >
            {mic.listening
              ? '⏹ Stop mic'
              : '🎤 Speak your answer'}
          </button>
        ) : (
          <p className="text-sm text-yellow-400">
            Voice input needs Chrome or Edge. You can still type your answers.
          </p>
        )}

        {mic.listening && (
          <span className="flex items-center gap-2 text-sm text-red-400">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Listening… (stops after 6s of silence)
          </span>
        )}
      </div>

      {mic.interim && (
        <p className="text-sm text-slate-400 italic">
          {mic.interim}
        </p>
      )}

      {mic.error && (
        <p className="text-red-400 text-sm">
          {mic.error}
        </p>
      )}

      {error && (
        <p className="text-red-400 text-sm">
          {error}
        </p>
      )}

      {/* Retry question if AI generation fails */}
      {error && !question && loading === '' && (
        <button
          onClick={() =>
            loadQuestion(rounds.map((r) => r.question))
          }
          className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg text-sm"
        >
          Try again
        </button>
      )}

      {!feedback ? (
        <button
          onClick={submit}
          disabled={!answer.trim() || loading !== '' || !question}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-5 py-2 rounded-lg"
        >
          {loading === 'evaluating'
            ? 'Evaluating…'
            : 'Submit answer'}
        </button>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-800 rounded-xl p-4 space-y-3">
            <p className="text-xl font-bold">
              Score:{' '}
              <span
                className={
                  feedback.score >= 7
                    ? 'text-green-400'
                    : feedback.score >= 4
                    ? 'text-yellow-400'
                    : 'text-red-400'
                }
              >
                {feedback.score}/10
              </span>
            </p>

            {/* Display topic only after grading */}
            <p className="text-xs text-slate-400">
              Topic: {topic}
            </p>

            <div>
              <p className="font-semibold text-green-400">
                Strengths
              </p>

              <ul className="list-disc ml-5 text-sm">
                {feedback.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div>
              <p className="font-semibold text-yellow-400">
                To improve
              </p>

              <ul className="list-disc ml-5 text-sm">
                {feedback.improvements.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <details className="bg-slate-800 rounded-xl p-4">
            <summary className="cursor-pointer font-semibold">
              Model answer
            </summary>

            <div className="prose prose-invert prose-sm max-w-none mt-3">
              <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                {feedback.modelAnswer}
              </ReactMarkdown>
            </div>
          </details>

          <button
            onClick={next}
            className="bg-blue-600 hover:bg-blue-500 px-5 py-2 rounded-lg"
          >
            {number >= config.totalQuestions
              ? 'Finish'
              : 'Next question'}
          </button>
        </div>
      )}
    </div>
  )
}
