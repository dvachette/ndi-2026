import { isApiError, type Item, type ItemInput } from '@ndi-2026/shared'

export class ApiRequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  })
  const body: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiRequestError(isApiError(body) ? body.error : `HTTP ${res.status}`, res.status)
  }
  // The API contract is typed in the shared package; responses are trusted here
  return body as T
}

export function fetchItems(): Promise<Item[]> {
  return request<Item[]>('/items')
}

export function createItem(input: ItemInput): Promise<Item> {
  return request<Item>('/items', { method: 'POST', body: JSON.stringify(input) })
}
