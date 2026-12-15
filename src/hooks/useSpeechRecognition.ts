
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

type Options = {
  onFinal: (text: string) => void
  silenceMs?: number
}

interface SpeechAlternative {
  transcript: string
  confidence: number
}

interface SpeechResult {
  readonly isFinal: boolean
  readonly length: number
  readonly [index: number]: SpeechAlternative
}

interface SpeechResultList {
  readonly length: number
  readonly [index: number]: SpeechResult
}

interface RecognitionEvent extends Event {
  readonly resultIndex: number
  readonly results: SpeechResultList
}

interface RecognitionErrorEvent extends Event {
  readonly error: string
  readonly message: string
}

interface BrowserSpeechRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean

  onstart: (() => void) | null
  onend: (() => void) | null
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null

  start(): void
  stop(): void
  abort(): void
}

type SpeechRecognitionConstructor =
  new () => BrowserSpeechRecognition

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

export function useSpeechRecognition({
  onFinal,
  silenceMs = 6000,
}: Options) {
  const speechWindow =
    typeof window !== 'undefined'
      ? (window as SpeechRecognitionWindow)
      : undefined

  const Ctor =
    speechWindow?.SpeechRecognition ??
    speechWindow?.webkitSpeechRecognition

  const supported = !!Ctor

  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')

  const recRef =
    useRef<BrowserSpeechRecognition | null>(null)

  const wantRef = useRef(false)

  const timerRef =
    useRef<number | undefined>(undefined)

  const onFinalRef = useRef(onFinal)

  useEffect(() => {
    onFinalRef.current = onFinal
  }, [onFinal])

  // Stop microphone recognition
  const stop = useCallback(() => {
    wantRef.current = false

    window.clearTimeout(timerRef.current)

    recRef.current?.stop()
  }, [])

  // Start microphone recognition
  const start = useCallback(() => {
    if (!Ctor || wantRef.current) return

    setError('')

    const rec = new Ctor()

    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true

    const armSilence = () => {
      window.clearTimeout(timerRef.current)

      timerRef.current = window.setTimeout(
        () => stop(),
        silenceMs
      )
    }

    rec.onstart = () => {
      setListening(true)
      armSilence()
    }

    // Process speech results
    rec.onresult = (event: RecognitionEvent) => {
      let live = ''

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i]
        const text = result[0].transcript

        if (result.isFinal) {
          const clean = text.trim()

          if (clean) {
            onFinalRef.current(clean)
          }
        } else {
          live += text
        }
      }

      setInterim(live)
      armSilence()
    }

    // Handle recognition errors
    rec.onerror = (event: RecognitionErrorEvent) => {
      switch (event.error) {
        case 'no-speech':
        case 'aborted':
          return

        case 'not-allowed':
        case 'service-not-allowed':
          setError(
            'Microphone blocked. Allow mic access in the browser address bar, and check Windows Settings → Privacy & security → Microphone.'
          )
          break

        case 'audio-capture':
          setError('No microphone found.')
          break

        case 'network':
          setError(
            'Speech service unreachable. Check your internet connection.'
          )
          break

        default:
          setError(
            `Speech recognition error: ${event.error}`
          )
      }

      wantRef.current = false
    }

    // Restart recognition when necessary
    rec.onend = () => {
      if (wantRef.current) {
        window.setTimeout(() => {
          if (
            !wantRef.current ||
            recRef.current !== rec
          ) {
            return
          }

          try {
            rec.start()
          } catch {
            wantRef.current = false
            setListening(false)
          }
        }, 250)

        return
      }

      window.clearTimeout(timerRef.current)

      setListening(false)
      setInterim('')
    }

    recRef.current = rec
    wantRef.current = true

    try {
      rec.start()
    } catch {
      wantRef.current = false
      setListening(false)

      setError(
        'Could not start speech recognition.'
      )
    }
  }, [Ctor, silenceMs, stop])

  // Clean up when the component unmounts
  useEffect(() => {
    return () => {
      wantRef.current = false

      window.clearTimeout(timerRef.current)

      const rec = recRef.current

      if (rec) {
        rec.onstart = null
        rec.onend = null
        rec.onresult = null
        rec.onerror = null

        rec.abort()
      }

      recRef.current = null
    }
  }, [])

  return {
    supported,
    listening,
    interim,
    error,
    start,
    stop,
  }
}
