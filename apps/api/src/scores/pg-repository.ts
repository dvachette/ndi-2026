import type { ScoreEntry } from '@ndi-2026/shared'
import type pg from 'pg'
import type { ScoreRepository } from './repository.js'

interface ScoreRow {
  id: number
  name: string
  cards: number
  completed: boolean
  level: number
  defeated: number
  duration_ms: number
  created_at: Date
}

const COLUMNS = 'id, name, cards, completed, level, defeated, duration_ms, created_at'

function toEntry(row: ScoreRow): ScoreEntry {
  return {
    id: row.id,
    name: row.name,
    cards: row.cards,
    completed: row.completed,
    level: row.level,
    defeated: row.defeated,
    durationMs: row.duration_ms,
    createdAt: row.created_at.toISOString(),
  }
}

export function createPgScoreRepository(pool: pg.Pool): ScoreRepository {
  return {
    async top(limit) {
      const { rows } = await pool.query<ScoreRow>(
        `SELECT ${COLUMNS} FROM scores ORDER BY cards DESC, duration_ms ASC, id ASC LIMIT $1`,
        [limit],
      )
      return rows.map(toEntry)
    },
    async create(input) {
      // The CTE snapshot does not see the inserted row, so the count is the number of better runs
      const { rows } = await pool.query<ScoreRow & { rank: number }>(
        `WITH inserted AS (
           INSERT INTO scores (name, cards, completed, level, defeated, duration_ms)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING ${COLUMNS}
         )
         SELECT inserted.*,
                (SELECT count(*) FROM scores s
                  WHERE s.cards > inserted.cards
                     OR (s.cards = inserted.cards AND s.duration_ms <= inserted.duration_ms)
                )::int + 1 AS rank
           FROM inserted`,
        [input.name, input.cards, input.completed, input.level, input.defeated, input.durationMs],
      )
      const row = rows[0]
      if (!row) throw new Error('INSERT returned no row')
      return { entry: toEntry(row), rank: row.rank }
    },
  }
}
