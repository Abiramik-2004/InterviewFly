import { describe, expect, it } from 'vitest'
import { getErrorMessage } from './http'

describe('getErrorMessage', () => {
  it('returns a readable message for an Error', () => {
    expect(getErrorMessage(new Error('Network failed'))).toBe(
      'Network failed'
    )
  })

  it('handles a string error', () => {
    expect(getErrorMessage('Something went wrong')).toBe(
      'Something went wrong'
    )
  })

  it('handles unknown errors', () => {
    expect(getErrorMessage(null)).toBe('An unexpected error occurred')
  })
})