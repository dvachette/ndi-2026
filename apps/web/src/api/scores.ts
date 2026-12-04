import type { ScoreCreated, ScoreEntry, ScoreInput } from '@ndi-2026/shared'
import { request } from './client'

export function fetchScores(limit = 10): Promise<ScoreEntry[]> {
  return request<ScoreEntry[]>(`/scores?limit=${limit}`)
}

export function submitScore(input: ScoreInput): Promise<ScoreCreated> {
  return request<ScoreCreated>('/scores', { method: 'POST', body: JSON.stringify(input) })
}
