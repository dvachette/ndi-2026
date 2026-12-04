// Code shared by the API and the web app: data contracts and validation schemas.

export interface HealthResponse {
  status: 'ok' | 'degraded'
  database: 'up' | 'down'
}

export interface ApiError {
  error: string
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof value.error === 'string'
  )
}

export * from './maze.js'
export * from './scores.js'
export * from './live.js'
export * from './ice.js'
