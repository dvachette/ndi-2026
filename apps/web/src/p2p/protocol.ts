import { updateVisibility, type GameState } from '@/game/engine'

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
>

export type FrameMessage = FrameFields & {
  type: 'frame'
  seq: number
  cards: number
}

export type SnapshotMessage = Omit<FrameMessage, 'type'> &
  Pick<GameState, 'maze' | 'exit'> & {
    type: 'snapshot'
  }

export interface EndMessage {
  type: 'end'
  seq: number
  completed: boolean
}

export type GameMessage = SnapshotMessage | FrameMessage | EndMessage

function frameFields(state: GameState): FrameFields & { cards: number } {
  return structuredClone({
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
    cards: state.owned.size,
  })
}

export function toFrame(state: GameState, seq: number): FrameMessage {
  return { type: 'frame', seq, ...frameFields(state) }
}

export function toSnapshot(state: GameState, seq: number): SnapshotMessage {
  return {
    type: 'snapshot',
    seq,
    ...frameFields(state),
    maze: structuredClone(state.maze),
    exit: { ...state.exit },
  }
}

export function toEnd(state: GameState, seq: number): EndMessage {
  return { type: 'end', seq, completed: state.completed }
}

// --- Côté spectateur -------------------------------------------------------------------

/** Ce que le spectateur reconstruit : juste ce que render() et le HUD lisent. */
export type SpectatorState = GameState & { cards: number }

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
