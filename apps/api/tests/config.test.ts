import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config.js'

describe('loadConfig', () => {
  it('parses the environment with defaults', () => {
    expect(loadConfig({ DATABASE_URL: 'postgres://u:p@localhost:5432/db' })).toEqual({
      DATABASE_URL: 'postgres://u:p@localhost:5432/db',
      API_PORT: 3000,
      CORS_ORIGINS: [],
    })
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
