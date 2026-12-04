import express from 'express'
import { scoreInputSchema, scoreQuerySchema, type ApiError } from '@ndi-2026/shared'
import type { ZodError } from 'zod'
import type { ScoreRepository } from './repository.js'

function badRequest(res: express.Response, error: ZodError): void {
  const body: ApiError = { error: error.issues.map((issue) => issue.message).join(', ') }
  res.status(400).json(body)
}

export function createScoreRouter(scores: ScoreRepository): express.Router {
  const router = express.Router()

  router.get('/', async (req, res) => {
    const parsed = scoreQuerySchema.safeParse(req.query)
    if (!parsed.success) return badRequest(res, parsed.error)
    res.json(await scores.top(parsed.data.limit))
  })

  router.post('/', async (req, res) => {
    const parsed = scoreInputSchema.safeParse(req.body)
    if (!parsed.success) return badRequest(res, parsed.error)
    const created = await scores.create(parsed.data)
    res.status(201).json(created)
  })

  return router
}
