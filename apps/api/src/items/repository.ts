import type { Item, ItemInput } from '@ndi-2026/shared'

export interface ItemRepository {
  list(): Promise<Item[]>
  create(input: ItemInput): Promise<Item>
}
