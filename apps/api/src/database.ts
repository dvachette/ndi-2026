import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { createPgItemRepository } from './items/pg-repository.js'
import type { ItemRepository } from './items/repository.js'
import { migrate } from './migrate.js'
import { createPgScoreRepository } from './scores/pg-repository.js'
import type { ScoreRepository } from './scores/repository.js'

const MIGRATIONS_DIR = fileURLToPath(new URL('../migrations', import.meta.url))

export interface Database {
  items: ItemRepository
  scores: ScoreRepository
  ping(): Promise<void>
  migrate(): Promise<void>
  close(): Promise<void>
}

export function createDatabase(url: string): Database {
  const pool = new pg.Pool({ connectionString: url })
  return {
    items: createPgItemRepository(pool),
    scores: createPgScoreRepository(pool),
    async ping() {
      await pool.query('SELECT 1')
    },
    async migrate() {
      const applied = await migrate(pool, MIGRATIONS_DIR)
      if (applied.length > 0) console.log(`Applied migrations: ${applied.join(', ')}`)
    },
    close: () => pool.end(),
  }
}
