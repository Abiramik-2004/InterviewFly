
let currentId = 0

/** Remove markdown so the voice doesn't read symbols or whole code blocks. */
export function stripForSpeech(md: string): string {
  return md
        .replace(/(?:^[ \t]*\|.*\|[ \t]*\n?)+/gm, ' The table is shown on screen. ')
    .replace(/```[\s\S]*?```/g, ' The code is shown on screen. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.startsWith('en'))

  return (
    voices.find((v) => /natural|online/i.test(v.name)) ||
    voices.find((v) => /google/i.test(v.name)) ||
    voices.find((v) => v.lang === 'en-US') ||
    voices[0]
  )
}

/** Speak text. onEnd only fires if this utterance finished (not if it was cancelled). */
export function speak(text: string, onEnd?: () => void) {
  if (!('speechSynthesis' in window)) {
    onEnd?.()
    return
  }

  window.speechSynthesis.cancel()
  const id = ++currentId

  const u = new SpeechSynthesisUtterance(stripForSpeech(text))
  u.lang = 'en-US'
  u.rate = 1

  const voice = pickVoice()
  if (voice) u.voice = voice

  const done = () => {
    if (id === currentId) onEnd?.()
  }

  u.onend = done

  u.onerror = (e) => {
    if (e.error === 'interrupted' || e.error === 'canceled') return
    done()
  }

  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  currentId++

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}
