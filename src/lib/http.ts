/** Retry-After can be seconds or a date. */
export function parseRetryAfter(
  value: string | null,
  now = Date.now()
): number | null {
  if (!value) return null

  const secs = Number(value)

  if (Number.isFinite(secs)) {
    return Math.max(0, secs * 1000)
  }

  const date = Date.parse(value)

  return Number.isNaN(date) ? null : Math.max(0, date - now)
}

export function sleep(
  ms: number,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      return reject(new DOMException('Aborted', 'AbortError'))
    }

    const onAbort = () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)

    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

type RetryOptions = {
  retries?: number
  timeoutMs?: number
  maxWaitMs?: number
  wait?: (ms: number, signal?: AbortSignal) => Promise<void>
}

const RETRY_STATUS = new Set([429, 500, 502, 503, 504])

const backoff = (attempt: number) => 1000 * 2 ** attempt

export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  opts: RetryOptions = {}
): Promise<Response> {
  const {
    retries = 2,
    timeoutMs = 90_000,
    maxWaitMs = 15_000,
    wait = sleep,
  } = opts

  const userSignal = init.signal ?? undefined

  for (let attempt = 0; ; attempt++) {
    const signal = timeoutMs
      ? userSignal
        ? AbortSignal.any([
            userSignal,
            AbortSignal.timeout(timeoutMs),
          ])
        : AbortSignal.timeout(timeoutMs)
      : userSignal

    let res: Response

    try {
      res = await fetch(url, { ...init, signal })
    } catch (e) {
      if (userSignal?.aborted) throw e

      if (attempt >= retries) {
        const timedOut = (e as Error).name === 'TimeoutError'

        throw new Error(
          timedOut
            ? 'The request timed out. Try again.'
            : 'Could not reach the server. Check your internet connection.',
          { cause: e }
        )
      }

      await wait(backoff(attempt), userSignal)
      continue
    }

    if (!RETRY_STATUS.has(res.status) || attempt >= retries) {
      return res
    }

    const hinted = parseRetryAfter(
      res.headers.get('retry-after')
    )

    if (hinted !== null && hinted > maxWaitMs) {
      return res
    }

    await res.body?.cancel().catch(() => {})

    await wait(
      Math.min(hinted ?? backoff(attempt), maxWaitMs),
      userSignal
    )
  }
}

export async function httpError(
  service: string,
  res: Response
): Promise<Error> {
  let body = ''

  try {
    body = (await res.text()).slice(0, 300)
  } catch {
    /* ignore */
  }

  switch (res.status) {
    case 400:
      return new Error(
        /api key/i.test(body)
          ? `${service} rejected your API key. Check it in the Settings tab.`
          : `${service} could not process the request (400). ${body.slice(0, 160)}`.trim()
      )

    case 401:
      return new Error(
        `${service} rejected your API key. Check it in the Settings tab.`
      )

    case 403:
      return new Error(
        `${service} denied access (403). Check that your key is active and allowed to use this model.`
      )

    case 404:
      return new Error(
        `${service} could not find the model (404). It may have been retired, so check the model name.`
      )

    case 413:
      return new Error(
        'The request was too large. Try a smaller image or shorter text.'
      )

    case 429: {
      const ms = parseRetryAfter(
        res.headers.get('retry-after')
      )

      const waitMessage =
        ms !== null
          ? `Wait about ${Math.max(1, Math.ceil(ms / 1000))} seconds`
          : 'Wait a minute'

      return new Error(
        `${service} rate limit reached. ${waitMessage} and try again.`
      )
    }

    default:
      if (res.status >= 500) {
        return new Error(
          `${service} is having problems right now (${res.status}). Try again in a moment.`
        )
      }

      return new Error(
        `${service} error ${res.status}: ${body.slice(0, 200)}`
      )
  }
}

