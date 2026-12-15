
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'

import { TYPE_INFO } from '../lib/interviewTypes'

import {
  evaluateAnswer,
  generateQuestion,
  type Config,
  type Feedback,
  type Round,
} from '../lib/interview'

import { useDeepgramRecognition } from '../hooks/useDeepgramRecognition'

import {
  speak,
  stopSpeaking,
} from '../lib/speech'

type Props = {
  config: Config
  onFinish: (rounds: Round[]) => void
  onQuit: () => void
}

export default function Session({
  config,
  onFinish,
  onQuit,
}: Props) {
  const [rounds, setRounds] =
    useState<Round[]>([])

  const [question, setQuestion] =
    useState('')

  const [topic, setTopic] =
    useState('')

  const [answer, setAnswer] =
    useState('')

  const [feedback, setFeedback] =
    useState<Feedback | null>(null)

  const [loading, setLoading] =
    useState<'' | 'question' | 'evaluating'>(
      'question'
    )

  const [error, setError] =
    useState('')

  const [voiceOut, setVoiceOut] =
    useState(true)

  const [autoListen, setAutoListen] =
    useState(true)

  const [speaking, setSpeaking] =
    useState(false)

  const speechGeneration = useRef(0)
  const autoListenRef = useRef(autoListen)
  const voiceOutRef = useRef(voiceOut)
  const mountedRef = useRef(false)
  const requestGeneration = useRef(0)

  const number = rounds.length + 1

  /* =========================
     COMPONENT LIFECYCLE
  ========================= */

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  /* =========================
     MICROPHONE
  ========================= */

  const appendAnswer = useCallback(
    (text: string) => {
      setAnswer(
        (prev) =>
          (prev ? prev.trimEnd() + ' ' : '') +
          text
      )
    },
    []
  )

  const mic = useDeepgramRecognition({
    onFinal: appendAnswer,
    silenceMs: 6000,
  })

  const {
    supported: micSupported,
    start: startMic,
    stop: stopMic,
  } = mic

  /* =========================
     SYNC VOICE SETTINGS
  ========================= */

  useEffect(() => {
    autoListenRef.current = autoListen
  }, [autoListen])

  useEffect(() => {
    voiceOutRef.current = voiceOut
  }, [voiceOut])

  /* =========================
     CANCEL CURRENT SPEECH
  ========================= */

  const cancelSpeech = useCallback(() => {
    speechGeneration.current++

    stopSpeaking()

    setSpeaking(false)
  }, [])

  /* =========================
     GENERATE QUESTION
  ========================= */

  const loadQuestion = useCallback(
    async (previous: string[]) => {
      const requestId =
        ++requestGeneration.current

      setLoading('question')
      setError('')

      try {
        const q = await generateQuestion(
          config,
          previous
        )

        if (
          !mountedRef.current ||
          requestId !== requestGeneration.current
        ) {
          return
        }

        setQuestion(q.text)
        setTopic(q.topic)
      } catch (err) {
        if (
          !mountedRef.current ||
          requestId !== requestGeneration.current
        ) {
          return
        }

        setError(
          err instanceof Error
            ? err.message
            : 'Could not generate a question.'
        )
      } finally {
        if (
          mountedRef.current &&
          requestId === requestGeneration.current
        ) {
          setLoading('')
        }
      }
    },
    [config]
  )

  /* =========================
     LOAD FIRST QUESTION

     Scheduled outside the effect
     to avoid synchronous state updates.
  ========================= */

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadQuestion([])
    }, 0)

    return () => {
      window.clearTimeout(timer)
    }
  }, [loadQuestion])

  /* =========================
     AUTOMATIC QUESTION SPEECH

     Local cancellation flag avoids
     accessing a changing ref in cleanup.
  ========================= */

  useEffect(() => {
    if (!question) return

    const generation =
      ++speechGeneration.current

    let cancelled = false

    const timer = window.setTimeout(() => {
      if (
        cancelled ||
        !voiceOutRef.current ||
        generation !== speechGeneration.current
      ) {
        return
      }

      setSpeaking(true)

      speak(question, () => {
        if (
          cancelled ||
          !mountedRef.current ||
          generation !== speechGeneration.current
        ) {
          return
        }

        setSpeaking(false)

        if (
          autoListenRef.current &&
          voiceOutRef.current &&
          micSupported
        ) {
          void startMic()
        }
      })
    }, 0)

    return () => {
      cancelled = true

      window.clearTimeout(timer)

      stopSpeaking()
    }
  }, [
    question,
    micSupported,
    startMic,
  ])

  /* =========================
     MICROPHONE TOGGLE
  ========================= */

  function toggleMic() {
    if (mic.listening) {
      stopMic()
    } else {
      cancelSpeech()

      void startMic()
    }
  }

  /* =========================
     REPLAY QUESTION
  ========================= */

  function replay() {
    if (!question || loading !== '') return

    stopMic()
    cancelSpeech()

    const generation =
      ++speechGeneration.current

    setSpeaking(true)

    speak(question, () => {
      if (
        !mountedRef.current ||
        generation !== speechGeneration.current
      ) {
        return
      }

      setSpeaking(false)
    })
  }

  /* =========================
     SUBMIT ANSWER
  ========================= */

  async function submit() {
    if (
      !answer.trim() ||
      !question ||
      loading !== '' ||
      feedback
    ) {
      return
    }

    stopMic()
    cancelSpeech()

    setLoading('evaluating')
    setError('')

    try {
      const result = await evaluateAnswer(
        config,
        question,
        answer.trim()
      )

      if (!mountedRef.current) return

      setFeedback(result)
    } catch (err) {
      if (!mountedRef.current) return

      setError(
        err instanceof Error
          ? err.message
          : 'Could not evaluate your answer.'
      )
    } finally {
      if (mountedRef.current) {
        setLoading('')
      }
    }
  }

  /* =========================
     NEXT QUESTION
  ========================= */

  async function next() {
    if (!feedback || loading !== '') return

    stopMic()
    cancelSpeech()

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

    if (
      updated.length >= config.totalQuestions
    ) {
      onFinish(updated)
      return
    }

    setAnswer('')
    setFeedback(null)
    setQuestion('')
    setTopic('')

    await loadQuestion(
      updated.map((round) => round.question)
    )
  }

  /* =========================
     QUIT INTERVIEW
  ========================= */

  function quit() {
    requestGeneration.current++

    stopMic()
    cancelSpeech()

    onQuit()
  }

  const placeholder =
    TYPE_INFO[config.type].placeholder

  const inputLocked =
    !!feedback ||
    loading !== '' ||
    !question

  /* =========================
     KEYBOARD SHORTCUTS

     Ctrl + Enter: Submit answer
     Ctrl + M: Toggle microphone
  ========================= */

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        !(event.ctrlKey || event.metaKey) ||
        feedback ||
        loading !== '' ||
        !question
      ) {
        return
      }

      if (
        event.key === 'Enter' &&
        answer.trim()
      ) {
        event.preventDefault()

        void submit()
      } else if (
        event.key.toLowerCase() === 'm' &&
        micSupported
      ) {
        event.preventDefault()

        toggleMic()
      }
    }

    window.addEventListener(
      'keydown',
      onKey
    )

    return () => {
      window.removeEventListener(
        'keydown',
        onKey
      )
    }
  })

  /* =========================
     INTERVIEW USER INTERFACE
  ========================= */

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-5">

      {/* Interview progress */}

      <div className="flex justify-between items-center text-sm text-slate-300/80">

        <span>
          {config.type}
          {' · '}
          {config.difficulty}
          {' · Question '}
          {Math.min(
            number,
            config.totalQuestions
          )}
          {' of '}
          {config.totalQuestions}
        </span>

        <button
          onClick={quit}
          className="hover:text-white"
        >
          Quit
        </button>

      </div>

      {/* Interview question */}

      <div className="glass rounded-2xl p-4 min-h-[5rem]">

        {loading === 'question' ? (
          <p className="text-slate-300/80">
            Interviewer is thinking…
          </p>
        ) : (
          <>
            {speaking && (
              <p className="text-xs text-green-400 mb-2">
                🔊 Interviewer is speaking…
              </p>
            )}

            <div className="prose prose-invert prose-sm max-w-none">

              <ReactMarkdown
                rehypePlugins={[rehypeHighlight]}
              >
                {question}
              </ReactMarkdown>

            </div>
          </>
        )}

      </div>

      {/* Voice controls */}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">

        <label className="flex items-center gap-2">

          <input
            type="checkbox"
            checked={voiceOut}
            onChange={(event) => {
              const enabled =
                event.target.checked

              voiceOutRef.current = enabled

              setVoiceOut(enabled)

              if (!enabled) {
                cancelSpeech()
              }
            }}
          />

          Read questions aloud

        </label>

        <label className="flex items-center gap-2">

          <input
            type="checkbox"
            checked={autoListen}
            disabled={!micSupported}
            onChange={(event) => {
              const enabled =
                event.target.checked

              autoListenRef.current = enabled

              setAutoListen(enabled)
            }}
          />

          Start mic after question

        </label>

        <button
          onClick={replay}
          disabled={
            !question ||
            loading !== '' ||
            !!feedback
          }
          className="hover:text-white disabled:opacity-40"
        >
          🔊 Replay question
        </button>

      </div>

      {/* Answer input */}

      <textarea
        value={answer}
        onChange={(event) =>
          setAnswer(event.target.value)
        }
        disabled={inputLocked}
        rows={10}
        placeholder={placeholder}
        className="
          w-full
          glass-input
          p-3
          font-mono
          text-sm
          outline-none
          disabled:opacity-60
        "
      />

      {/* Microphone button */}

      <div className="flex items-center gap-3 min-h-[2.5rem]">

        {micSupported ? (
          <button
            onClick={toggleMic}
            disabled={inputLocked}
            className={`
              px-4 py-2
              rounded-lg
              disabled:opacity-40
              ${
                mic.listening
                  ? 'btn-danger'
                  : 'btn-glass'
              }
            `}
          >
            {mic.listening
              ? '⏹ Stop mic'
              : '🎤 Speak your answer'}
          </button>
        ) : (
          <p className="text-sm text-yellow-400">
            Voice input needs a supported browser.
            You can still type your answers.
          </p>
        )}

        {mic.listening && (
          <span className="flex items-center gap-2 text-sm text-red-400">

            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />

            Listening… (stops after 6s of silence)

          </span>
        )}

      </div>

      {/* Interim speech transcription */}

      {mic.interim && (
        <p className="text-sm text-slate-300/80 italic">
          {mic.interim}
        </p>
      )}

      {/* Microphone error */}

      {mic.error && (
        <p
          role="alert"
          className="text-red-400 text-sm"
        >
          {mic.error}
        </p>
      )}

      {/* Application error */}

      {error && (
        <p
          role="alert"
          className="text-red-400 text-sm"
        >
          {error}
        </p>
      )}

      {/* Retry question generation */}

      {error &&
        !question &&
        loading === '' && (
          <button
            onClick={() =>
              void loadQuestion(
                rounds.map(
                  (round) => round.question
                )
              )
            }
            className="btn-glass px-4 py-2 rounded-lg text-sm"
          >
            Try again
          </button>
        )}

      {/* Submit answer */}

      {!feedback ? (
        <button
          onClick={() => void submit()}
          disabled={
            !answer.trim() ||
            loading !== '' ||
            !question
          }
          className="
            btn-primary
            disabled:opacity-40
            px-5 py-2
            rounded-lg
          "
        >
          {loading === 'evaluating'
            ? 'Evaluating…'
            : 'Submit answer'}
        </button>
      ) : (
        <div className="space-y-4">

          {/* Interview feedback */}

          <div className="glass rounded-2xl p-4 space-y-3">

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

            {/* Question topic */}

            <p className="text-xs text-slate-300/80">
              Topic: {topic}
            </p>

            {/* Strengths */}

            <div>

              <p className="font-semibold text-green-400">
                Strengths
              </p>

              <ul className="list-disc ml-5 text-sm">

                {feedback.strengths.map(
                  (strength, index) => (
                    <li key={index}>
                      {strength}
                    </li>
                  )
                )}

              </ul>

            </div>

            {/* Improvements */}

            <div>

              <p className="font-semibold text-yellow-400">
                To improve
              </p>

              <ul className="list-disc ml-5 text-sm">

                {feedback.improvements.map(
                  (improvement, index) => (
                    <li key={index}>
                      {improvement}
                    </li>
                  )
                )}

              </ul>

            </div>

          </div>

          {/* Model answer */}

          <details className="glass rounded-2xl p-4">

            <summary className="cursor-pointer font-semibold">
              Model answer
            </summary>

            <div className="prose prose-invert prose-sm max-w-none mt-3">

              <ReactMarkdown
                rehypePlugins={[rehypeHighlight]}
              >
                {feedback.modelAnswer}
              </ReactMarkdown>

            </div>

          </details>

          {/* Next question or finish */}

          <button
            onClick={() => void next()}
            disabled={loading !== ''}
            className="
              btn-primary
              px-5 py-2
              rounded-lg
              disabled:opacity-40
            "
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
