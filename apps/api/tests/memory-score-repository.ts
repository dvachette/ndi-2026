import type { ScoreEntry } from '@ndi-2026/shared'
import type { ScoreRepository } from '../src/scores/repository.js'

const better = (a: ScoreEntry, b: ScoreEntry) =>
  b.cards - a.cards || a.durationMs - b.durationMs || a.id - b.id

/** In-memory ScoreRepository for tests. */
export function createMemoryScoreRepository(): ScoreRepository {
  const entries: ScoreEntry[] = []
  return {
    top: (limit) => Promise.resolve([...entries].sort(better).slice(0, limit)),
    create: (input) => {
      const entry: ScoreEntry = {
        ...input,
        id: entries.length + 1,
        createdAt: new Date().toISOString(),
      }
      entries.push(entry)
      const rank = [...entries].sort(better).indexOf(entry) + 1
      return Promise.resolve({ entry, rank })
    },
  }
}
