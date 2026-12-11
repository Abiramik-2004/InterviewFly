
import { useCallback, useEffect, useRef, useState } from 'react'

type Options = {
  onFinal: (text: string) => void
  silenceMs?: number
}

export function useSpeechRecognition({ onFinal, silenceMs = 6000 }: Options) {
  const Ctor =
    typeof window !== 'undefined'
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : undefined

  const supported = !!Ctor

  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')

  const recRef = useRef<any>(null)
  const wantRef = useRef(false)
  const timerRef = useRef<number | undefined>(undefined)
  const onFinalRef = useRef(onFinal)

  useEffect(() => {
    onFinalRef.current = onFinal
  }, [onFinal])

  const stop = useCallback(() => {
    wantRef.current = false
    window.clearTimeout(timerRef.current)
    recRef.current?.stop()
  }, [])

  const start = useCallback(() => {
    if (!Ctor || wantRef.current) return

    setError('')

    const rec = new Ctor()
    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true

    const armSilence = () => {
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => stop(), silenceMs)
    }

    rec.onstart = () => {
      setListening(true)
      armSilence()
    }

    rec.onresult = (e: any) => {
      let live = ''

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        const text: string = result[0].transcript

        if (result.isFinal) {
          const clean = text.trim()
          if (clean) onFinalRef.current(clean)
        } else {
          live += text
        }
      }

      setInterim(live)
      armSilence()
    }

    rec.onerror = (e: any) => {
      switch (e.error) {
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
          setError('Speech service unreachable. Check your internet connection.')
          break

        default:
          setError(`Speech recognition error: ${e.error}`)
      }

      wantRef.current = false
    }

    rec.onend = () => {
      if (wantRef.current) {
        window.setTimeout(() => {
          if (!wantRef.current) return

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
    }
  }, [Ctor, silenceMs, stop])

  useEffect(() => {
    return () => {
      wantRef.current = false
      window.clearTimeout(timerRef.current)
      recRef.current?.abort()
    }
  }, [])

  return { supported, listening, interim, error, start, stop }
}
