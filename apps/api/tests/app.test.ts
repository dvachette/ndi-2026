import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createMemoryItemRepository } from './memory-repository.js'

function setup(ping: () => Promise<void> = () => Promise.resolve()) {
  return createApp({ items: createMemoryItemRepository(), ping })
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
