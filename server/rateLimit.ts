import type {
  Request,
  Response,
  NextFunction,
} from 'express'

type RateLimitEntry = {
  count: number
  resetAt: number
}

const requests = new Map<string, RateLimitEntry>()

export function createRateLimiter(
  maxRequests: number,
  windowMs: number
) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const now = Date.now()
    const key = req.ip || 'unknown'

    let entry = requests.get(key)

    if (!entry || now >= entry.resetAt) {
      entry = {
        count: 0,
        resetAt: now + windowMs,
      }

      requests.set(key, entry)
    }

    entry.count += 1

    if (entry.count > maxRequests) {
      res.setHeader(
        'Retry-After',
        Math.ceil((entry.resetAt - now) / 1000)
      )

      res.status(429).json({
        error: 'Too many requests. Please try again later.',
      })

      return
    }

    next()
  }
}