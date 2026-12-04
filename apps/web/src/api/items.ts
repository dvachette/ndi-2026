import type { Item, ItemInput } from '@ndi-2026/shared'
import { request } from './client'

export { ApiRequestError } from './client'

export function fetchItems(): Promise<Item[]> {
  return request<Item[]>('/items')
}

export function createItem(input: ItemInput): Promise<Item> {
  return request<Item>('/items', { method: 'POST', body: JSON.stringify(input) })
}
