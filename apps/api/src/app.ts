import express, { type ErrorRequestHandler, type RequestHandler } from 'express'
import { itemInputSchema, type ApiError, type HealthResponse } from '@ndi-2026/shared'
import type { ItemRepository } from './items/repository.js'
import { createIceRouter, type IceOptions } from './ice/router.js'
import { createMazeRouter } from './maze/router.js'
import type { ScoreRepository } from './scores/repository.js'
import { createScoreRouter } from './scores/router.js'

export interface AppDeps {
  items: ItemRepository
  scores: ScoreRepository
  /** Resolves when the database answers. */
  ping: () => Promise<void>
  /** Browser origins allowed to call the API cross-origin (the web app on its own domain). */
  corsOrigins?: readonly string[]
  /** WebRTC servers for the spectator mode; default: public STUN only. */
  ice?: IceOptions
}

const DEFAULT_ICE: IceOptions = {
  stunUrls: ['stun:stun.l.google.com:19302'],
  turnUrls: [],
  ttlSeconds: 0,
}

/** Minimal CORS: GET/POST with a JSON body, for the listed origins only. */
function cors(origins: readonly string[]): RequestHandler {
  return (req, res, next) => {
    res.vary('Origin')
    const origin = req.headers.origin
    if (origin && origins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin)
      if (req.method === 'OPTIONS') {
        res.set({
          'Access-Control-Allow-Methods': 'GET, POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '600',
        })
        res.status(204).end()
        return
      }
    }
    next()
  }
}

function httpStatusOf(err: unknown): number {
  if (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof err.status === 'number'
  ) {
    return err.status
  }
  return 500
}

export function createApp(deps: AppDeps): express.Express {
  const app = express()
  app.disable('x-powered-by')
  if (deps.corsOrigins?.length) app.use(cors(deps.corsOrigins))
  app.use(express.json({ limit: '100kb' }))

  const api = express.Router()

  api.get('/health', async (_req, res) => {
    let database: HealthResponse['database'] = 'up'
    try {
      await deps.ping()
    } catch {
      database = 'down'
    }
    const body: HealthResponse = { status: database === 'up' ? 'ok' : 'degraded', database }
    res.status(database === 'up' ? 200 : 503).json(body)
  })

  api.get('/items', async (_req, res) => {
    res.json(await deps.items.list())
  })

  api.post('/items', async (req, res) => {
    const parsed = itemInputSchema.safeParse(req.body)
    if (!parsed.success) {
      const body: ApiError = { error: parsed.error.issues.map((issue) => issue.message).join(', ') }
      res.status(400).json(body)
      return
    }
    res.status(201).json(await deps.items.create(parsed.data))
  })

  api.use('/maze', createMazeRouter())
  api.use('/scores', createScoreRouter(deps.scores))
  api.use('/ice-servers', createIceRouter(deps.ice ?? DEFAULT_ICE))

  app.use('/api', api)
  app.use('/api', (_req, res) => {
    const body: ApiError = { error: 'Not found' }
    res.status(404).json(body)
  })

  // Express 5 forwards rejected promises of async handlers here
  const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
    const status = httpStatusOf(err)
    if (status >= 500) console.error(err)
    const body: ApiError = { error: status >= 500 ? 'Internal server error' : 'Bad request' }
    res.status(status).json(body)
  }
  app.use(errorHandler)

  return app
}
