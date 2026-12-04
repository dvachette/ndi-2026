import type { ScoreCreated, ScoreEntry, ScoreInput } from '@ndi-2026/shared'

/** Ranking: more cards first, then shorter duration, then the earliest run. */
export interface ScoreRepository {
  top(limit: number): Promise<ScoreEntry[]>
  create(input: ScoreInput): Promise<ScoreCreated>
}
