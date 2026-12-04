// Contrat entre le joueur et les spectateurs : ce qui passe dans le DataChannel.
// Le joueur transforme son GameState en messages ; le spectateur reconstruit ce que le joueur voit.
import { updateVisibility, type GameState } from '@/game/engine'
import type { GameMessage as LogMessage } from '@/stores/game'

export type { LogMessage }

/** Ce qui change pendant un niveau : envoyé ~15 fois par seconde. */
type FrameFields = Pick<
  GameState,
  | 'level'
  | 'time'
  | 'elapsed'
  | 'hp'
  | 'status'
  | 'player'
  | 'playerGlide'
  | 'monsters'
  | 'chests'
  | 'portals'
  | 'effects'
  | 'combat'
  | 'chestOpening'
  | 'tokens'
  | 'completed'
  | 'defeated'
> & {
  /** Cartes gagnées pendant la partie, dans l'ordre (GameState.owned est un Set : pas de JSON). */
  ownedCards: string[]
  /** Le journal affiché sous le jeu, le plus récent en premier. */
  messages: LogMessage[]
}

export type FrameMessage = FrameFields & { type: 'frame'; seq: number }

/** Tout ce qu'il faut pour dessiner la partie depuis zéro : début, changement de niveau, nouveau spectateur. */
export type SnapshotMessage = FrameFields &
  Pick<GameState, 'maze' | 'exit'> & { type: 'snapshot'; seq: number }

export interface EndMessage {
  type: 'end'
  seq: number
  completed: boolean
}

export type GameMessage = SnapshotMessage | FrameMessage | EndMessage

/**
 * Copie les champs qui bougent. La copie est profonde : le moteur modifie son état en place,
 * un message gardé de côté ne doit pas changer après coup.
 */
function frameFields(state: GameState, messages: readonly LogMessage[]): FrameFields {
  const fields = structuredClone({
    level: state.level,
    time: state.time,
    elapsed: state.elapsed,
    hp: state.hp,
    status: state.status,
    player: state.player,
    playerGlide: state.playerGlide,
    monsters: state.monsters,
    chests: state.chests,
    portals: state.portals,
    effects: state.effects,
    combat: state.combat,
    chestOpening: state.chestOpening,
    tokens: state.tokens,
    completed: state.completed,
    defeated: state.defeated,
    ownedCards: [...state.owned],
  })
  // Pas dans structuredClone : le journal vient du store, ce sont des objets réactifs de Vue
  // (des Proxy), que structuredClone refuse. On recopie les champs à la main.
  return { ...fields, messages: messages.map(({ id, text, tone }) => ({ id, text, tone })) }
}

export function toFrame(
  state: GameState,
  seq: number,
  messages: readonly LogMessage[] = [],
): FrameMessage {
  return { type: 'frame', seq, ...frameFields(state, messages) }
}

export function toSnapshot(
  state: GameState,
  seq: number,
  messages: readonly LogMessage[] = [],
): SnapshotMessage {
  return {
    type: 'snapshot',
    seq,
    ...frameFields(state, messages),
    maze: structuredClone(state.maze),
    exit: { ...state.exit },
  }
}

export function toEnd(state: GameState, seq: number): EndMessage {
  return { type: 'end', seq, completed: state.completed }
}

// --- Côté spectateur -------------------------------------------------------------------

/** Ce que le spectateur reconstruit : ce que render() lit, plus ce que le joueur voit autour. */
export type SpectatorState = GameState & Pick<FrameFields, 'ownedCards' | 'messages'>

/**
 * Rebâtit un état dessinable à partir d'un snapshot. Les champs que le spectateur n'a pas
 * (rng, chestOpener, owned…) ne sont jamais lus par render() : il ne fait que dessiner.
 */
export function fromSnapshot(snapshot: SnapshotMessage): SpectatorState {
  const blank = () => snapshot.maze.matrix.map((row) => row.map(() => false))
  const { type: _type, seq: _seq, ...fields } = snapshot
  const state = { ...fields, seen: blank(), visible: blank() } as unknown as SpectatorState
  updateVisibility(state)
  return state
}

/** Applique une frame sur l'état du spectateur, puis recalcule ce que le joueur voit. */
export function applyFrame(state: SpectatorState, frame: FrameMessage): void {
  const { type: _type, seq: _seq, ...fields } = frame
  Object.assign(state, fields)
  updateVisibility(state)
}
