import type { Item } from '@ndi-2026/shared'
import type pg from 'pg'
import type { ItemRepository } from './repository.js'

interface ItemRow {
  id: number
  title: string
  created_at: Date
}

function toItem(row: ItemRow): Item {
  return { id: row.id, title: row.title, createdAt: row.created_at.toISOString() }
}

export function createPgItemRepository(pool: pg.Pool): ItemRepository {
  return {
    async list() {
      const { rows } = await pool.query<ItemRow>(
        'SELECT id, title, created_at FROM items ORDER BY id',
      )
      return rows.map(toItem)
    },
    async create(input) {
      const { rows } = await pool.query<ItemRow>(
        'INSERT INTO items (title) VALUES ($1) RETURNING id, title, created_at',
        [input.title],
      )
      const row = rows[0]
      if (!row) throw new Error('INSERT returned no row')
      return toItem(row)
    },
  }
}
