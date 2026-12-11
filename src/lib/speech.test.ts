import { describe, expect, it } from 'vitest'
import { speak, stopSpeaking } from './speech'

describe('speech utilities', () => {
  it('exports speak as a function', () => {
    expect(typeof speak).toBe('function')
  })

  it('exports stopSpeaking as a function', () => {
    expect(typeof stopSpeaking).toBe('function')
  })

  it('can stop speech without throwing', () => {
    expect(() => stopSpeaking()).not.toThrow()
  })
})