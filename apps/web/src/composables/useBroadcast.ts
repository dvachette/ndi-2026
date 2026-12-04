import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { LiveAnnounce } from '@ndi-2026/shared'
import { joinRoom, type P2P } from '@/p2p/p2p'
import { toEnd, toFrame, toSnapshot, type GameMessage } from '@/p2p/protocol'
import { useGameStore } from '@/stores/game'

/** ~15 frames par seconde : assez fluide pour regarder, léger pour le réseau. */
const FRAME_INTERVAL_MS = 1000 / 15

/**
 * Côté joueur : ouvre une room P2P et y diffuse la partie en cours.
 * Le serveur ne fait que présenter les spectateurs au joueur ; la partie passe par les DataChannels.
 */
export function useBroadcast() {
  const game = useGameStore()
  // Le joueur crée la room : il y arrive le premier, il en est donc l'hôte
  const room = crypto.randomUUID().slice(0, 8)
  const watchUrl = computed(() => `${location.origin}/watch/${room}`)
  const spectators = ref(0)
  const error = ref<string | null>(null)

  let p2p: P2P | null = null
  let seq = 0
  let lastFrameAt = -Infinity
  let unsubscribe: (() => void) | null = null
  let stopped = false

  const broadcast = (message: GameMessage) => p2p?.broadcast(message)
  /** L'annuaire ne reçoit que le nom et l'état : de quoi trouver la partie, pas son contenu. */
  const announce = (status: LiveAnnounce['status']) =>
    p2p?.announce({ playerName: game.playerName, status })

  onMounted(async () => {
    try {
      const joined = await joinRoom(room)
      if (stopped) return joined.leave() // la vue a été quittée pendant la connexion
      p2p = joined
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err)
      return
    }

    // Un spectateur arrive : il reçoit l'état actuel complet, puis suivra les frames
    p2p.onPeerJoined((peerId) => {
      spectators.value++
      if (game.state) p2p?.send(peerId, toSnapshot(game.state, seq++, game.messages))
    })
    p2p.onPeerLeft(() => {
      spectators.value = Math.max(0, spectators.value - 1)
    })

    unsubscribe = game.onGame((state, event) => {
      switch (event.type) {
        case 'start':
          announce('playing')
          broadcast(toSnapshot(state, seq++, game.messages))
          lastFrameAt = -Infinity
          break
        case 'level': // nouveau labyrinthe : tout le monde repart d'un snapshot
          broadcast(toSnapshot(state, seq++, game.messages))
          lastFrameAt = -Infinity
          break
        case 'tick':
          if (event.now - lastFrameAt < FRAME_INTERVAL_MS) return
          lastFrameAt = event.now
          broadcast(toFrame(state, seq++, game.messages))
          break
        case 'gameover':
          announce('ended')
          broadcast(toEnd(state, seq++))
          break
        case 'quit':
          announce('waiting')
          broadcast(toEnd(state, seq++))
          break
      }
    })
  })

  onUnmounted(() => {
    stopped = true
    unsubscribe?.()
    p2p?.leave()
  })

  return { room, watchUrl, spectators, error }
}
