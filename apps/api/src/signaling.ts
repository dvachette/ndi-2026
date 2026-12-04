import type { Server } from 'node:http'
import { randomUUID } from 'node:crypto'
import { WebSocketServer, type WebSocket } from 'ws'

type Room = {
  hostId: string
  members: Map<string, WebSocket> // userId -> socket
}

const send = (socket: WebSocket, message: unknown): void => {
  socket.send(JSON.stringify(message))
}

export const createWebSocketConnexion = (server: Server): WebSocketServer => {
  const socketServer = new WebSocketServer({ server, path: '/signal' })

  const rooms = new Map<string, Room>()

  socketServer.on('connection', (socket, request) => {
    console.log(`WS connected from ${request.socket.remoteAddress}`)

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
            room = { hostId: userId, members: new Map() }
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
      }

      for (const member of room.members.values()) {
        send(member, { type: 'peer-left', userId, hostId: room.hostId })
      }
      console.log(`${userId} left ${currentRoom}`)
    })
  })

  return socketServer
}
