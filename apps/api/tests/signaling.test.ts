import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WebSocket, type WebSocketServer } from 'ws'
import type { LiveRoom } from '@ndi-2026/shared'
import { createWebSocketConnexion } from '../src/signaling.js'

const HEARTBEAT_MS = 40

let server: Server
let signaling: WebSocketServer
let url: string
const sockets: WebSocket[] = []

beforeEach(async () => {
  server = createServer()
  signaling = createWebSocketConnexion(server, { heartbeatMs: HEARTBEAT_MS })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/signal`
})

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.terminate()
  signaling.close()
  await new Promise((resolve) => server.close(resolve))
})

/** Opens a client; autoPong false plays a browser that vanished without closing its connection. */
async function connect(autoPong = true): Promise<WebSocket> {
  const socket = new WebSocket(url, { autoPong })
  sockets.push(socket)
  await new Promise((resolve) => socket.once('message', resolve)) // welcome
  return socket
}

async function host(room: string, autoPong = true): Promise<WebSocket> {
  const socket = await connect(autoPong)
  socket.send(JSON.stringify({ type: 'join', room }))
  await new Promise((resolve) => socket.once('message', resolve)) // joined
  socket.send(JSON.stringify({ type: 'announce', live: { playerName: room, status: 'playing' } }))
  return socket
}

async function listRooms(): Promise<string[]> {
  const socket = await connect()
  socket.send(JSON.stringify({ type: 'list' }))
  const message = await new Promise<string>((resolve) =>
    socket.once('message', (data) => resolve(data.toString())),
  )
  socket.terminate()
  return (JSON.parse(message) as { rooms: LiveRoom[] }).rooms.map((r) => r.room)
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('signaling heartbeat', () => {
  it('drops a game whose player stopped answering, keeps the live ones', async () => {
    await host('alive')
    await host('dead', false)
    await sleep(20)
    expect((await listRooms()).sort()).toEqual(['alive', 'dead'])

    // Two missed pings at most: the dead socket is cut, its room disappears
    await sleep(HEARTBEAT_MS * 3)
    expect(await listRooms()).toEqual(['alive'])
  })
})
