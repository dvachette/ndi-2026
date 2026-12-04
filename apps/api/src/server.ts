import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { createDatabase } from './database.js'

const config = loadConfig()
const db = createDatabase(config.DATABASE_URL)
await db.migrate()

const app = createApp({
  items: db.items,
  scores: db.scores,
  ping: () => db.ping(),
  corsOrigins: config.CORS_ORIGINS,
})
const server = app.listen(config.API_PORT, (err) => {
  if (err) throw err
  console.log(`API listening on port ${config.API_PORT}`)
})

function shutdown(signal: string): void {
  console.log(`${signal} received, shutting down`)
  server.close(() => {
    void db.close().finally(() => process.exit(0))
  })
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
