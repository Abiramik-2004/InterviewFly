
import { describe, expect, it } from 'vitest'
import { redactContact } from './redact'

describe('redactContact', () => {
  it('removes email addresses', () => {
    expect(
      redactContact('Mail me: jane.doe+work@example.co.in today')
    ).toBe('Mail me: [email] today')
  })

  it('removes phone numbers in common formats', () => {
    expect(redactContact('Call +91 98765 43210 now')).toContain('[phone]')
    expect(redactContact('Call (415) 555-2671 now')).toContain('[phone]')
  })

  it('keeps year ranges and short numbers', () => {
    const text = 'Software Engineer, 2019 - 2023, improved latency by 40%'
    expect(redactContact(text)).toBe(text)
  })
})