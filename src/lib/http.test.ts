import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchWithRetry, httpError, parseRetryAfter } from './http'

const noWait = async () => {}

afterEach(() => vi.unstubAllGlobals())

describe('parseRetryAfter', () => {
  it('reads seconds and dates, ignores junk', () => {
    expect(parseRetryAfter('7')).toBe(7000)
    expect(parseRetryAfter(new Date(Date.now() + 5000).toUTCString())).toBeGreaterThan(3000)
    expect(parseRetryAfter(null)).toBeNull()
    expect(parseRetryAfter('soon')).toBeNull()
  })
})

describe('fetchWithRetry', () => {
  it('retries a 429 and then succeeds', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('slow down', { status: 429 }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const res = await fetchWithRetry('https://x.test', {}, { wait: noWait })
    expect(res.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not retry a 401', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('no', { status: 401 }))
    vi.stubGlobal('fetch', fetchMock)

    const res = await fetchWithRetry('https://x.test', {}, { wait: noWait })
    expect(res.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('returns the 429 without waiting when Retry-After is very long', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 429, headers: { 'retry-after': '120' } }))
    vi.stubGlobal('fetch', fetchMock)

    const res = await fetchWithRetry('https://x.test', {}, { wait: noWait })
    expect(res.status).toBe(429)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('gives a friendly error after repeated network failures', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchWithRetry('https://x.test', {}, { wait: noWait })).rejects.toThrow(/internet connection/)
    expect(fetchMock).toHaveBeenCalledTimes(3) // 1 try + 2 retries
  })

  it('rethrows immediately when the user cancels', async () => {
    const controller = new AbortController()
    controller.abort()
    const fetchMock = vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError'))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchWithRetry('https://x.test', { signal: controller.signal }, { wait: noWait })).rejects.toThrow(
      'Aborted'
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('httpError', () => {
  it('explains common failures clearly', async () => {
    expect((await httpError('Groq', new Response('', { status: 401 }))).message).toMatch(/Settings tab/)
    expect((await httpError('Groq', new Response('', { status: 404 }))).message).toMatch(/retired/)
    expect((await httpError('Groq', new Response('', { status: 503 }))).message).toMatch(/having problems/)
    expect((await httpError('Gemini', new Response('API key not valid', { status: 400 }))).message).toMatch(/API key/)
  })

  it('tells you how long to wait on a rate limit', async () => {
    const res = new Response('', { status: 429, headers: { 'retry-after': '30' } })
    expect((await httpError('Groq', res)).message).toMatch(/30 seconds/)
  })
})