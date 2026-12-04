import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { createDatabase } from './database.js'
import * as http from 'node:http'
import { createWebSocketConnexion } from './signaling.js'

const config = loadConfig()
const db = createDatabase(config.DATABASE_URL)
await db.migrate()

const app = createApp({
  items: db.items,
  scores: db.scores,
  ping: () => db.ping(),
  corsOrigins: config.CORS_ORIGINS,
  ice: {
    stunUrls: config.STUN_URLS,
    turnUrls: config.TURN_URLS,
    turnSecret: config.TURN_SECRET,
    ttlSeconds: config.TURN_TTL_SECONDS,
  },
})

const server = http.createServer(app)

createWebSocketConnexion(server)

server.listen(config.API_PORT, () => {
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
