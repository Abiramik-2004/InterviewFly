import { useCallback, useEffect, useRef, useState } from 'react'
import { getKey } from '../lib/keys'

type Options = {
  onFinal: (text: string) => void // called with each finished phrase
  silenceMs?: number // auto-stop after this much silence
}

type Phase = 'idle' | 'connecting' | 'live' | 'closing'

const DG_URL =
  'wss://api.deepgram.com/v1/listen?model=nova-2&language=en&smart_format=true&interim_results=true'

/** Same interface as useSpeechRecognition, but powered by Deepgram so it works inside Electron. */
export function useDeepgramRecognition({ onFinal, silenceMs = 6000 }: Options) {
  const supported =
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined'

  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')

  const phase = useRef<Phase>('idle')
  const session = useRef(0) // bumps on every start/close so stale callbacks can be ignored
  const socket = useRef<WebSocket | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const media = useRef<MediaStream | null>(null)
  const silenceTimer = useRef<number | undefined>(undefined)
  const closeTimer = useRef<number | undefined>(undefined)
  const onFinalRef = useRef(onFinal)

  useEffect(() => {
    onFinalRef.current = onFinal
  }, [onFinal])

  const releaseMic = useCallback(() => {
    if (recorder.current && recorder.current.state !== 'inactive') {
      try {
        recorder.current.stop()
      } catch {
        /* ignore */
      }
    }
    recorder.current = null
    media.current?.getTracks().forEach((t) => t.stop())
    media.current = null
  }, [])

  /** Tear everything down immediately. */
  const hardClose = useCallback(() => {
    session.current++
    window.clearTimeout(silenceTimer.current)
    window.clearTimeout(closeTimer.current)
    releaseMic()
    const sock = socket.current
    socket.current = null
    if (sock) {
      sock.onopen = sock.onmessage = sock.onerror = sock.onclose = null
      try {
        sock.close()
      } catch {
        /* ignore */
      }
    }
    phase.current = 'idle'
    setListening(false)
    setInterim('')
  }, [releaseMic])

  /** Stop recording but let Deepgram send back the last words before closing. */
  const stop = useCallback(() => {
    window.clearTimeout(silenceTimer.current)
    if (phase.current === 'connecting') {
      hardClose()
      return
    }
    if (phase.current !== 'live') return

    phase.current = 'closing'
    releaseMic()
    setListening(false)

    const sock = socket.current
    if (sock && sock.readyState === WebSocket.OPEN) {
      try {
        sock.send(JSON.stringify({ type: 'CloseStream' }))
      } catch {
        /* ignore */
      }
      closeTimer.current = window.setTimeout(hardClose, 1500)
    } else {
      hardClose()
    }
  }, [hardClose, releaseMic])

  const start = useCallback(async () => {
    if (phase.current === 'closing') hardClose()
    if (phase.current !== 'idle') return

    phase.current = 'connecting'
    const id = ++session.current
    setError('')

    const fail = (message: string) => {
      if (id !== session.current) return
      hardClose()
      setError(message)
    }

    try {
      const key = await getKey('deepgram')
      if (id !== session.current) return
      if (!key) return fail('Add your Deepgram key in the Settings tab first.')

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      if (id !== session.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      media.current = stream

      const mimeType = ['audio/webm;codecs=opus', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported(m))
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      recorder.current = rec

      // Browsers can't set headers on WebSockets, so Deepgram accepts the key as a subprotocol.
      const sock = new WebSocket(DG_URL, ['token', key])
      socket.current = sock

      const armSilence = () => {
        window.clearTimeout(silenceTimer.current)
        silenceTimer.current = window.setTimeout(() => stop(), silenceMs)
      }

      rec.ondataavailable = (e) => {
        if (e.data.size > 0 && sock.readyState === WebSocket.OPEN) sock.send(e.data)
      }

      sock.onopen = () => {
        if (id !== session.current) return
        phase.current = 'live'
        rec.start(250) // send audio in 250 ms chunks
        setListening(true)
        armSilence()
      }

      sock.onmessage = (ev) => {
        if (id !== session.current) return
        let msg: { type?: string; is_final?: boolean; channel?: { alternatives?: { transcript?: string }[] } }
        try {
          msg = JSON.parse(ev.data)
        } catch {
          return
        }
        if (!msg || msg.type !== 'Results') return

        const text: string = msg.channel?.alternatives?.[0]?.transcript?.trim() ?? ''
        if (!text) return
        if (phase.current === 'live') armSilence() // heard speech, so reset the silence timer

        if (msg.is_final) {
          onFinalRef.current(text)
          setInterim('')
        } else {
          setInterim(text)
        }
      }

      sock.onerror = () =>
        fail('Could not connect to Deepgram. Check your internet connection and your key (Settings → Test).')

      sock.onclose = () => {
        if (id !== session.current) return
        if (phase.current === 'live') fail('The connection to Deepgram was lost.')
        else hardClose()
      }
    } catch (e) {
      const name = (e as DOMException).name
      fail(
        name === 'NotAllowedError'
          ? 'Microphone blocked. Check Windows Settings → Privacy & security → Microphone.'
          : name === 'NotFoundError'
          ? 'No microphone found.'
          : name === 'NotReadableError'
          ? 'The microphone is being used by another app.'
          : `Could not start the microphone: ${(e as Error).message}`
      )
    }
  }, [hardClose, silenceMs, stop])

  useEffect(() => hardClose, [hardClose]) // clean up on unmount

  return { supported, listening, interim, error, start, stop }
}

