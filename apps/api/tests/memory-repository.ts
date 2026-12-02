import type { Item, ItemInput } from '@ndi-2026/shared'
import type { ItemRepository } from '../src/items/repository.js'

/** In-memory ItemRepository for tests. */
export function createMemoryItemRepository(): ItemRepository {
  const items: Item[] = []
  return {
    list: () => Promise.resolve([...items]),
    create: (input: ItemInput) => {
      const item: Item = {
        id: items.length + 1,
        title: input.title,
        createdAt: new Date().toISOString(),
      }
      items.push(item)
      return Promise.resolve(item)
    },
  }
}
