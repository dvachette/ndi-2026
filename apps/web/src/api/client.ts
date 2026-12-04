import { isApiError } from '@ndi-2026/shared'

export class ApiRequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
  }
}

/** API origin when it has its own domain (set at build time); empty: same origin, /api. */
const API_BASE = import.meta.env.VITE_API_URL ?? ''

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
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
