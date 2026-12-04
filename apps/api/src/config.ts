import { z } from 'zod'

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
})

export type Config = z.infer<typeof envSchema>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = envSchema.safeParse(env)
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}
