
import type { SessionRecord } from './storage'

export type TopicStat = {
  topic: string
  avg: number
  count: number
}

/** Average score per topic, weakest first. */
export function topicStats(
  sessions: SessionRecord[]
): TopicStat[] {
  const map = new Map<
    string,
    { sum: number; count: number }
  >()

  for (const s of sessions) {
    for (const r of s.rounds) {
      const topic = r.topic || 'General'

      const entry = map.get(topic) ?? {
        sum: 0,
        count: 0,
      }

      entry.sum += r.feedback.score
      entry.count += 1

      map.set(topic, entry)
    }
  }

  return [...map]
    .map(([topic, { sum, count }]) => ({
      topic,
      avg: sum / count,
      count,
    }))
    .sort((a, b) => a.avg - b.avg)
}
