// Annuaire des parties en direct, tenu par le serveur de signaling.
// Il ne contient que de quoi trouver une partie : le jeu lui-même passe en pair-à-pair.
import { z } from './zod.js'
import { playerNameSchema } from './scores.js'

export const liveStatusSchema = z.enum(['waiting', 'playing', 'ended'])

export type LiveStatus = z.infer<typeof liveStatusSchema>

/** Ce que le joueur (hôte de la room) annonce au serveur. */
export const liveAnnounceSchema = z.object({
  playerName: playerNameSchema,
  status: liveStatusSchema,
})

export type LiveAnnounce = z.infer<typeof liveAnnounceSchema>

/** Une partie telle que la liste des spectateurs la montre. */
export interface LiveRoom extends LiveAnnounce {
  room: string
  spectators: number
  /** ISO 8601 : début de la partie en cours. */
  since: string
}
