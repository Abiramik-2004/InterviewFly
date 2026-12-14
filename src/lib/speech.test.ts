import { describe, expect, it } from 'vitest'
import { speak, stopSpeaking, stripForSpeech } from './speech'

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

describe('stripForSpeech', () => {
  it('does not read out markdown tables', () => {
    const out = stripForSpeech(
      'Given this table:\n| id | name |\n|----|------|\n| 1 | Asha |\nWrite a query.'
    )

    expect(out).toContain('The table is shown on screen')
    expect(out).not.toContain('Asha')
    expect(out).toContain('Write a query')
  })
})