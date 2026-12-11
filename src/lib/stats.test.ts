import { describe, expect, it } from 'vitest'
import { topicStats } from './stats'

describe('topicStats', () => {
  it('returns an empty result when there are no sessions', () => {
    expect(topicStats([])).toEqual([])
  })
})