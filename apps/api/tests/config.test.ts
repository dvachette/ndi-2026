import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config.js'

describe('loadConfig', () => {
  it('parses the environment with defaults', () => {
    expect(loadConfig({ DATABASE_URL: 'postgres://u:p@localhost:5432/db' })).toEqual({
      DATABASE_URL: 'postgres://u:p@localhost:5432/db',
      API_PORT: 3000,
      CORS_ORIGINS: [],
      STUN_URLS: ['stun:stun.l.google.com:19302'],
      TURN_URLS: [],
      TURN_SECRET: undefined,
      TURN_TTL_SECONDS: 43200,
    })
  })

  it('parses the TURN settings, an empty secret meaning none', () => {
    const base = { DATABASE_URL: 'postgres://x', TURN_URLS: 'turn:t.example.org:3478' }
    expect(loadConfig({ ...base, TURN_SECRET: '' }).TURN_SECRET).toBeUndefined()
    const config = loadConfig({ ...base, TURN_SECRET: 'x'.repeat(32), TURN_TTL_SECONDS: '600' })
    expect(config.TURN_URLS).toEqual(['turn:t.example.org:3478'])
    expect(config.TURN_TTL_SECONDS).toBe(600)
  })

  it('rejects a short TURN secret and non-TURN URLs', () => {
    expect(() => loadConfig({ DATABASE_URL: 'postgres://x', TURN_SECRET: 'short' })).toThrow(
      /TURN_SECRET/,
    )
    expect(() => loadConfig({ DATABASE_URL: 'postgres://x', TURN_URLS: 'https://x' })).toThrow(
      /TURN_URLS/,
    )
  })

  it('parses the allowed CORS origins', () => {
    const config = loadConfig({
      DATABASE_URL: 'postgres://u:p@localhost:5432/db',
      CORS_ORIGINS: 'https://ndi-2026.dvachette.fr, http://localhost:3100',
    })
    expect(config.CORS_ORIGINS).toEqual(['https://ndi-2026.dvachette.fr', 'http://localhost:3100'])
  })

  it('rejects a CORS origin with a path', () => {
    expect(() =>
      loadConfig({ DATABASE_URL: 'postgres://x', CORS_ORIGINS: 'https://example.org/app' }),
    ).toThrow(/CORS_ORIGINS/)
  })

  it('fails on a missing DATABASE_URL', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/)
  })
})
