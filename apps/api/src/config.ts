import { z } from 'zod'

/** Comma-separated list, blanks removed. */
const list = (fallback = '') =>
  z
    .string()
    .default(fallback)
    .transform((value) =>
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    )

const envSchema = z.object({
  DATABASE_URL: z.string().startsWith('postgres', { error: 'must be a postgres:// URL' }),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  /** Comma-separated origins allowed to call the API from a browser (the web app's domain). */
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(
      z.array(
        z
          .string()
          .regex(/^https?:\/\/[^/]+$/, { error: 'must be origins like https://example.org' }),
      ),
    ),
  /** STUN servers given to the spectator mode (WebRTC). */
  STUN_URLS: list('stun:stun.l.google.com:19302').pipe(
    z.array(z.string().regex(/^stuns?:/, { error: 'must be stun: URLs' })),
  ),
  /** TURN servers (coturn), used with TURN_SECRET. */
  TURN_URLS: list().pipe(z.array(z.string().regex(/^turns?:/, { error: 'must be turn: URLs' }))),
  /** coturn's static-auth-secret; unset: no TURN server, STUN only. */
  TURN_SECRET: z
    .string()
    .min(32, { error: 'must be at least 32 characters' })
    .optional()
    .or(z.literal('').transform(() => undefined)),
  /** Validity of the temporary TURN credentials. */
  TURN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .min(60)
    .max(7 * 24 * 3600)
    .default(12 * 3600),
})

export type Config = z.infer<typeof envSchema>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = envSchema.safeParse(env)
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}
