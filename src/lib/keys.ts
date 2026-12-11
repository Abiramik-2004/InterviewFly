export type KeyName = 'groq' | 'gemini' | 'deepgram'
export const KEY_NAMES: KeyName[] = ['groq', 'gemini', 'deepgram']

export type KeyStatus = { available: boolean; saved: Record<KeyName, boolean> }

type DesktopApi = {
  isElectron: true
  keys: {
    status(): Promise<KeyStatus>
    set(name: KeyName, value: string): Promise<void>
    get(name: KeyName): Promise<string>
    remove(name: KeyName): Promise<void>
  }
}

declare global {
  interface Window {
    api?: DesktopApi
  }
}

export const isDesktop = () => typeof window !== 'undefined' && !!window.api?.isElectron

// ---- Browser fallback (only used when you run plain `npm run dev` in Chrome) ----
const BROWSER_KEY = 'interview-coach:keys:browser:v1'

function readBrowser(): Partial<Record<KeyName, string>> {
  try {
    return JSON.parse(localStorage.getItem(BROWSER_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function writeBrowser(obj: Partial<Record<KeyName, string>>) {
  localStorage.setItem(BROWSER_KEY, JSON.stringify(obj))
}

// ---- Public API ----
export async function getKey(name: KeyName): Promise<string> {
  if (window.api) return window.api.keys.get(name)
  return readBrowser()[name] ?? ''
}

export async function saveKey(name: KeyName, value: string): Promise<void> {
  const v = value.trim()
  if (window.api) return window.api.keys.set(name, v)
  writeBrowser({ ...readBrowser(), [name]: v })
}

export async function removeKey(name: KeyName): Promise<void> {
  if (window.api) return window.api.keys.remove(name)
  const next = readBrowser()
  delete next[name]
  writeBrowser(next)
}

export async function keyStatus(): Promise<KeyStatus> {
  if (window.api) return window.api.keys.status()
  const b = readBrowser()
  return {
    available: true,
    saved: { groq: !!b.groq, gemini: !!b.gemini, deepgram: !!b.deepgram },
  }
}

// ---- Light "is this key valid?" checks (these do not use up AI tokens) ----
export type TestResult = { ok: boolean; message: string }

async function httpCheck(url: string, headers: Record<string, string>): Promise<TestResult> {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) })
    if (res.ok) return { ok: true, message: 'Key works.' }
    if (res.status === 401 || res.status === 403 || res.status === 400) {
      return { ok: false, message: 'The service rejected this key.' }
    }
    if (res.status === 429) return { ok: true, message: 'Key is valid (rate limit hit right now).' }
    return { ok: false, message: `Unexpected response (${res.status}).` }
  } catch {
    return { ok: false, message: 'Could not reach the service. Check your internet connection.' }
  }
}

// Deepgram's REST API is not meant for browsers, so test the same WebSocket path used for recording.
function testDeepgram(key: string): Promise<TestResult> {
  return new Promise((resolve) => {
    let settled = false
    const done = (r: TestResult) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      try {
        sock.close()
      } catch {
        /* ignore */
      }
      resolve(r)
    }
    const sock = new WebSocket('wss://api.deepgram.com/v1/listen?model=nova-2', ['token', key])
    const timer = window.setTimeout(() => done({ ok: false, message: 'Timed out connecting to Deepgram.' }), 8000)
    sock.onopen = () => done({ ok: true, message: 'Key works.' })
    sock.onerror = () =>
      done({ ok: false, message: 'Could not connect. The key may be wrong, or you may be offline.' })
    sock.onclose = () =>
      done({ ok: false, message: 'Could not connect. The key may be wrong, or you may be offline.' })
  })
}

export function testKey(name: KeyName, value: string): Promise<TestResult> {
  const v = value.trim()
  if (!v) return Promise.resolve({ ok: false, message: 'Enter a key first.' })
  if (name === 'groq') return httpCheck('https://api.groq.com/openai/v1/models', { Authorization: `Bearer ${v}` })
  if (name === 'gemini') {
    return httpCheck('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { 'x-goog-api-key': v })
  }
  return testDeepgram(v)
}