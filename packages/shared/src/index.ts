// Code shared by the API and the web app: data contracts and validation schemas.
import { z } from 'zod'

// No code generation: zod would otherwise probe `new Function`, which the web app's CSP blocks
// (and reports in the console). Parsing stays fast enough for these small payloads.
z.config({ jitless: true })

export const itemInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Title is required' })
    .max(200, { error: 'Title is too long (200 characters max)' }),
})

export type ItemInput = z.infer<typeof itemInputSchema>

export interface Item {
  id: number
  title: string
  createdAt: string
}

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
