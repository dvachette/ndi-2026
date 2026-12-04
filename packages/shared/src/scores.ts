// Anonymous speedrun leaderboard: a free name, no account.
// Ranking: most cards collected in the run, then the fastest time (ties between 100% runs).
import { z } from './zod.js'

export const PLAYER_NAME_MAX = 20

export const playerNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Name is required' })
  .max(PLAYER_NAME_MAX, { error: `Name is too long (${PLAYER_NAME_MAX} characters max)` })
  .regex(/^[^\p{C}]+$/u, { error: 'Name contains invalid characters' })

const count = z.int().min(0).max(10_000)

/** What a finished run reports. */
export const scoreInputSchema = z.object({
  name: playerNameSchema,
  /** Cards collected during this run. */
  cards: z.int().min(0).max(1000),
  /** True when the run collected every card. */
  completed: z.boolean(),
  level: z.int().min(1).max(1000),
  defeated: count,
  durationMs: z
    .int()
    .min(0)
    .max(24 * 3600 * 1000),
})

export type ScoreInput = z.infer<typeof scoreInputSchema>

export const scoreQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export interface ScoreEntry extends ScoreInput {
  id: number
  createdAt: string
}

export interface ScoreCreated {
  entry: ScoreEntry
  /** 1-based position in the leaderboard. */
  rank: number
}
