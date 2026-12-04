import type { Server } from 'node:http'
import { randomUUID } from 'node:crypto'
import { WebSocketServer, type WebSocket } from 'ws'
import { liveAnnounceSchema, type LiveAnnounce, type LiveRoom } from '@ndi-2026/shared'

type Room = {
  hostId: string
  members: Map<string, WebSocket> // userId -> socket
  /** Ce que le joueur a annoncé pour l'annuaire ; null tant qu'il n'a rien annoncé. */
  live: (LiveAnnounce & { since: string }) | null
}

const send = (socket: WebSocket, message: unknown): void => {
  socket.send(JSON.stringify(message))
}

/**
 * Battement de cœur : un navigateur qui disparaît sans fermer sa connexion (réseau coupé, veille,
 * onglet tué sur mobile) laisse une socket ouverte côté serveur, et sa partie resterait listée.
 * Chaque socket reçoit un ping régulièrement ; sans pong avant le suivant, elle est coupée, ce qui
 * déclenche 'close' et retire le joueur de sa room. Les pings gardent aussi la connexion active
 * derrière le reverse proxy, qui coupe les WebSockets inactives.
 */
export const HEARTBEAT_MS = 30_000

export const createWebSocketConnexion = (
  server: Server,
  { heartbeatMs = HEARTBEAT_MS }: { heartbeatMs?: number } = {},
): WebSocketServer => {
  const socketServer = new WebSocketServer({ server, path: '/signal' })

  const rooms = new Map<string, Room>()
  const alive = new WeakMap<WebSocket, boolean>()

  const heartbeat = setInterval(() => {
    for (const socket of socketServer.clients) {
      if (alive.get(socket) === false) {
        socket.terminate()
        continue
      }
      alive.set(socket, false)
      socket.ping()
    }
  }, heartbeatMs)
  socketServer.on('close', () => clearInterval(heartbeat))

  socketServer.on('connection', (socket, request) => {
    console.log(`WS connected from ${request.socket.remoteAddress}`)
    alive.set(socket, true)
    socket.on('pong', () => alive.set(socket, true))

    const userId = randomUUID()
    let currentRoom: string | null = null;

    send(socket, { type: 'welcome', userId })

    socket.on('message', (data) => {
      let message
      try {
        message = JSON.parse(data.toString())
      } catch (err) {
        console.warn(`Invalid message from ${userId}`, err)
        return
      }

      switch (message.type) {
        case 'join': {
          if (currentRoom !== null || typeof message.room !== 'string') return

          let room = rooms.get(message.room)
          if (!room) {
            room = { hostId: userId, members: new Map(), live: null }
            rooms.set(message.room, room)
          }

          for (const member of room.members.values()) {
            send(member, { type: 'peer-joined', userId })
          }

          room.members.set(userId, socket)
          currentRoom = message.room

          send(socket, {
            type: 'joined',
            room: message.room,
            hostId: room.hostId,
            peers: [...room.members.keys()].filter((id) => id !== userId),
          })
          console.log(`${userId} joined ${message.room} (host: ${room.hostId}, ${room.members.size} members)`)
          break
        }

        case 'signal': {
          if (currentRoom === null) return

          const room = rooms.get(currentRoom)
          if (!room) return;

          const target = room.members.get(message.to)
          if (!target) return

          send(target, { type: 'signal', from: userId, data: message.data })

          break
        }

        // Le joueur annonce son nom et l'état de sa partie, pour l'annuaire
        case 'announce': {
          if (currentRoom === null) return
          const room = rooms.get(currentRoom)
          if (!room || room.hostId !== userId) return // seul l'hôte parle pour sa room

          const parsed = liveAnnounceSchema.safeParse(message.live)
          if (!parsed.success) return

          // `since` repart de zéro à chaque nouvelle partie
          const since =
            parsed.data.status === 'playing' && room.live?.status !== 'playing'
              ? new Date().toISOString()
              : (room.live?.since ?? new Date().toISOString())
          room.live = { ...parsed.data, since }
          break
        }

        // La liste des parties en direct : pas besoin d'être dans une room
        case 'list': {
          const list: LiveRoom[] = []
          for (const [name, room] of rooms) {
            if (!room.live) continue
            list.push({ room: name, ...room.live, spectators: room.members.size - 1 })
          }
          send(socket, { type: 'rooms', rooms: list })
          break
        }

        default:
          console.warn(`Unknown message type from ${userId}: ${message.type}`)
      }
    })

    socket.on('close', () => {
      if (currentRoom === null) return
      const room = rooms.get(currentRoom)
      if (!room) return

      room.members.delete(userId)

      // Room vide : on la supprime
      if (room.members.size === 0) {
        rooms.delete(currentRoom)
        console.log(`Room ${currentRoom} deleted`)
        return
      }

      // L'hôte part : le suivant devient hôte
      if (room.hostId === userId) {
        room.hostId = room.members.keys().next().value!
        room.live = null // le joueur est parti : la partie n'est plus listée
      }

      for (const member of room.members.values()) {
        send(member, { type: 'peer-left', userId, hostId: room.hostId })
      }
      console.log(`${userId} left ${currentRoom}`)
    })
  })

  return socketServer
}
