import { createHmac } from 'node:crypto'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createMemoryItemRepository } from './memory-repository.js'
import { createMemoryScoreRepository } from './memory-score-repository.js'

function setup(ping: () => Promise<void> = () => Promise.resolve()) {
  return createApp({
    items: createMemoryItemRepository(),
    scores: createMemoryScoreRepository(),
    ping,
  })
}

describe('GET /api/health', () => {
  it('reports ok when the database answers', async () => {
    const res = await request(setup()).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', database: 'up' })
  })

  it('reports degraded when the database is down', async () => {
    const res = await request(setup(() => Promise.reject(new Error('down')))).get('/api/health')
    expect(res.status).toBe(503)
    expect(res.body).toEqual({ status: 'degraded', database: 'down' })
  })
})

describe('/api/items', () => {
  it('creates then lists items', async () => {
    const app = setup()
    const created = await request(app).post('/api/items').send({ title: '  Buy milk ' })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({ id: 1, title: 'Buy milk' })

    const list = await request(app).get('/api/items')
    expect(list.status).toBe(200)
    expect(list.body).toHaveLength(1)
  })

  it('rejects an empty title', async () => {
    const res = await request(setup()).post('/api/items').send({ title: '   ' })
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Title is required' })
  })

  it('rejects malformed JSON', async () => {
    const res = await request(setup())
      .post('/api/items')
      .set('Content-Type', 'application/json')
      .send('{"title":')
    expect(res.status).toBe(400)
  })
})

describe('unknown routes', () => {
  it('returns a JSON 404 under /api', async () => {
    const res = await request(setup()).get('/api/nope')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Not found' })
  })
})

describe('GET /api/maze', () => {
  it('generates a maze with the default size and openings', async () => {
    const res = await request(setup()).get('/api/maze')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ size: { x: 15, y: 10 }, start: 'WEST', end: 'EAST' })
    expect(res.body.matrix).toHaveLength(21)
    expect(res.body.matrix[0]).toHaveLength(31)
  })

  it('honours the query parameters', async () => {
    const res = await request(setup()).get('/api/maze?width=4&height=3&start=NORTH&end=SOUTH')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ size: { x: 4, y: 3 }, start: 'NORTH', end: 'SOUTH' })
    expect(res.body.matrix).toHaveLength(7)
  })

  it('rejects an invalid size', async () => {
    const res = await request(setup()).get('/api/maze?width=0&height=500')
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/at least 1/)
    expect(res.body.error).toMatch(/at most 100/)
  })

  it('rejects an unknown side', async () => {
    const res = await request(setup()).get('/api/maze?start=UP')
    expect(res.status).toBe(400)
  })
})

describe('/api/scores', () => {
  const run = {
    name: '  Ada ',
    cards: 31,
    completed: true,
    level: 4,
    defeated: 2,
    durationMs: 300_000,
  }

  it('records a run and returns its rank', async () => {
    const res = await request(setup()).post('/api/scores').send(run)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ rank: 1, entry: { name: 'Ada', cards: 31, completed: true } })
  })

  it('ranks by cards collected, then by time', async () => {
    const app = setup()
    await request(app)
      .post('/api/scores')
      .send({ ...run, name: 'Slow', durationMs: 400_000 })
    await request(app)
      .post('/api/scores')
      .send({ ...run, name: 'Fast', durationMs: 200_000 })
    await request(app)
      .post('/api/scores')
      .send({ ...run, name: 'Partial', cards: 30, completed: false, durationMs: 60_000 })
    const created = await request(app)
      .post('/api/scores')
      .send({ ...run, name: 'Fastest', durationMs: 199_000 })
    expect(created.body.rank).toBe(1)

    const res = await request(app).get('/api/scores?limit=4')
    expect(res.status).toBe(200)
    expect(res.body.map((e: { name: string }) => e.name)).toEqual([
      'Fastest',
      'Fast',
      'Slow',
      'Partial',
    ])
  })

  it('rejects an empty name or a negative count', async () => {
    const res = await request(setup())
      .post('/api/scores')
      .send({ ...run, name: ' ', cards: -1 })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/Name is required/)
  })

  it('rejects an invalid limit', async () => {
    const res = await request(setup()).get('/api/scores?limit=500')
    expect(res.status).toBe(400)
  })
})

describe('CORS', () => {
  const app = () =>
    createApp({
      items: createMemoryItemRepository(),
      scores: createMemoryScoreRepository(),
      ping: () => Promise.resolve(),
      corsOrigins: ['https://ndi-2026.dvachette.fr'],
    })

  it('answers the preflight of the web app origin', async () => {
    const res = await request(app())
      .options('/api/scores')
      .set('Origin', 'https://ndi-2026.dvachette.fr')
      .set('Access-Control-Request-Method', 'POST')
    expect(res.status).toBe(204)
    expect(res.headers['access-control-allow-origin']).toBe('https://ndi-2026.dvachette.fr')
    expect(res.headers['access-control-allow-headers']).toBe('Content-Type')
  })

  it('allows the web app origin on regular requests', async () => {
    const res = await request(app())
      .get('/api/scores')
      .set('Origin', 'https://ndi-2026.dvachette.fr')
    expect(res.headers['access-control-allow-origin']).toBe('https://ndi-2026.dvachette.fr')
  })

  it('ignores other origins', async () => {
    const res = await request(app()).get('/api/scores').set('Origin', 'https://evil.example')
    expect(res.headers['access-control-allow-origin']).toBeUndefined()
  })
})

describe('GET /api/ice-servers', () => {
  it('gives the public STUN server only by default', async () => {
    const res = await request(setup()).get('/api/ice-servers')
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toEqual({
      iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }],
      ttlSeconds: 0,
    })
  })

  it('signs temporary TURN credentials, without revealing the secret', async () => {
    const secret = 's'.repeat(40)
    const app = createApp({
      items: createMemoryItemRepository(),
      scores: createMemoryScoreRepository(),
      ping: () => Promise.resolve(),
      ice: {
        stunUrls: [],
        turnUrls: ['turn:t.example.org:3478'],
        turnSecret: secret,
        ttlSeconds: 600,
      },
    })
    const before = Math.floor(Date.now() / 1000)
    const res = await request(app).get('/api/ice-servers')
    const turn = res.body.iceServers[0]
    expect(res.body.ttlSeconds).toBe(600)
    expect(turn.urls).toEqual(['turn:t.example.org:3478'])
    const expiry = Number(turn.username)
    expect(expiry).toBeGreaterThanOrEqual(before + 600)
    expect(expiry).toBeLessThanOrEqual(before + 601)
    expect(turn.credential).toBe(createHmac('sha1', secret).update(turn.username).digest('base64'))
    expect(JSON.stringify(res.body)).not.toContain(secret)
  })
})
