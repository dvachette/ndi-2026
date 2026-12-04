import type { LiveAnnounce } from '@ndi-2026/shared'

type Json = unknown
type MessageHandler = (from: string, data: Json) => void
type PeerHandler = (peerId: string) => void

/** Ce que le serveur de signaling (apps/api/src/signaling.ts) peut nous envoyer. */
type SignalData = { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
type ServerMessage =
  | { type: 'welcome'; userId: string }
  | { type: 'joined'; room: string; hostId: string; peers: string[] }
  | { type: 'peer-joined'; userId: string }
  | { type: 'peer-left'; userId: string; hostId: string }
  | { type: 'signal'; from: string; data: SignalData }

const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }]

export interface P2P {
  readonly myId: string
  readonly hostId: string
  broadcast(data: Json): void
  send(to: string, data: Json): void
  onMessage(handler: MessageHandler): void
  onPeerJoined(handler: PeerHandler): void
  onPeerLeft(handler: PeerHandler): void
  /** Hôte seulement : met à jour l'annuaire des parties en direct (passe par le serveur, pas en P2P). */
  announce(live: LiveAnnounce): void
  leave(): void
}

export function joinRoom(room: string): Promise<P2P> {
  return new Promise((resolve, reject) => {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(`${protocol}://${location.host}/signal`)

    const peers = new Map<string, RTCPeerConnection>()
    const channels = new Map<string, RTCDataChannel>()
    const messageHandlers: MessageHandler[] = []
    const joinedHandlers: PeerHandler[] = []
    const leftHandlers: PeerHandler[] = []
    let myId = ''
    let hostId = ''
    let queue = Promise.resolve()

    const sendSignal = (to: string, data: Json) => {
      ws.send(JSON.stringify({ type: 'signal', to, data }))
    }

    const setupChannel = (peerId: string, channel: RTCDataChannel) => {
      const markOpen = () => {
        if (channels.get(peerId) === channel) return // déjà signalé
        channels.set(peerId, channel)
        for (const handler of joinedHandlers) handler(peerId)
      }
      channel.onopen = markOpen
      // Côté ondatachannel, le canal peut arriver déjà ouvert : onopen ne se déclencherait jamais
      if (channel.readyState === 'open') markOpen()
      channel.onmessage = (e) => {
        const data: Json = JSON.parse(e.data)
        for (const handler of messageHandlers) handler(peerId, data)
      }
      channel.onclose = () => {
        channels.delete(peerId)
      }
    }

    const createPeer = (peerId: string): RTCPeerConnection => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
      pc.onicecandidate = (e) => {
        if (e.candidate) sendSignal(peerId, { candidate: e.candidate })
      }
      pc.ondatachannel = (e) => setupChannel(peerId, e.channel)
      peers.set(peerId, pc)
      return pc
    }

    const removePeer = (peerId: string) => {
      peers.get(peerId)?.close()
      peers.delete(peerId)
      channels.delete(peerId)
      for (const handler of leftHandlers) handler(peerId)
    }

    const api: P2P = {
      get myId() {
        return myId
      },
      get hostId() {
        return hostId
      },
      broadcast(data) {
        const text = JSON.stringify(data)
        for (const channel of channels.values()) channel.send(text)
      },
      send(to, data) {
        channels.get(to)?.send(JSON.stringify(data))
      },
      onMessage(handler) {
        messageHandlers.push(handler)
      },
      onPeerJoined(handler) {
        joinedHandlers.push(handler)
      },
      onPeerLeft(handler) {
        leftHandlers.push(handler)
      },
      announce(live) {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'announce', live }))
      },
      leave() {
        for (const pc of peers.values()) pc.close()
        peers.clear()
        channels.clear()
        ws.close()
      },
    }

    const handle = async (msg: ServerMessage) => {
      switch (msg.type) {
        case 'welcome':
          myId = msg.userId
          break

        case 'joined':
          hostId = msg.hostId
          for (const peerId of msg.peers) {
            const pc = createPeer(peerId)
            setupChannel(peerId, pc.createDataChannel('game'))
            await pc.setLocalDescription(await pc.createOffer())
            sendSignal(peerId, { sdp: pc.localDescription })
          }
          resolve(api)
          break

        case 'signal': {
          const pc = peers.get(msg.from) ?? createPeer(msg.from)
          if (msg.data.sdp) {
            await pc.setRemoteDescription(msg.data.sdp)
            if (msg.data.sdp.type === 'offer') {
              await pc.setLocalDescription(await pc.createAnswer())
              sendSignal(msg.from, { sdp: pc.localDescription })
            }
          }
          if (msg.data.candidate) await pc.addIceCandidate(msg.data.candidate)
          break
        }

        case 'peer-left':
          hostId = msg.hostId
          removePeer(msg.userId)
          break
      }
    }

    ws.onmessage = (e) => {
      queue = queue.then(() => handle(JSON.parse(e.data))).catch(console.error)
    }
    ws.onopen = () => ws.send(JSON.stringify({ type: 'join', room }))
    ws.onerror = () => reject(new Error('Connexion au serveur de signaling impossible'))
  })
}
