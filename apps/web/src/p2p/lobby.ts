import type { LiveRoom } from '@ndi-2026/shared'

const REFRESH_MS = 3000

/**
 * Suit la liste des parties en direct : demande l'annuaire au serveur de signaling toutes les
 * quelques secondes. Renvoie la fonction qui arrête le suivi.
 */
export function watchLobby(onRooms: (rooms: LiveRoom[]) => void, onError: () => void): () => void {
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
  const ws = new WebSocket(`${protocol}://${location.host}/signal`)
  let timer: ReturnType<typeof setInterval> | undefined

  const ask = () => ws.send(JSON.stringify({ type: 'list' }))

  ws.onopen = () => {
    ask()
    timer = setInterval(ask, REFRESH_MS)
  }
  ws.onmessage = (e) => {
    const message = JSON.parse(e.data) as { type: string; rooms?: LiveRoom[] }
    if (message.type === 'rooms' && message.rooms) onRooms(message.rooms)
  }
  ws.onerror = onError

  return () => {
    clearInterval(timer)
    ws.close()
  }
}
