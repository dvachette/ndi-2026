import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().startsWith('postgres', { error: 'must be a postgres:// URL' }),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
})

export type Config = z.infer<typeof envSchema>

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = envSchema.safeParse(env)
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}
