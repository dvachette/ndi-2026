import { markRaw, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { ScoreCreated } from '@ndi-2026/shared'
import { submitScore } from '@/api/scores'
import { CARDS, cardById, type InventionCard } from '@/game/cards'
import { EFFECTS, type EffectDef } from '@/game/effects'
import {
  MAX_HP,
  answerCombat,
  closeChest,
  closeCombat,
  createGame,
  gambleChest,
  update,
  type GameOptions,
  type GameState,
  type GameStatus,
  type MessageTone,
  type MoveInput,
} from '@/game/engine'
import { createRng } from '@/game/rng'
import { useCollectionStore } from '@/stores/collection'

const MAX_MESSAGES = 5

export interface HudEffect extends EffectDef {
  secondsLeft: number
}

export interface HudCombat {
  card: InventionCard
  options: number[]
  answer: number | null
}

export interface HudChest {
  /** Cards the chest gave. */
  cards: InventionCard[]
  /** null until a token is gambled; then the extra cards won (possibly none). */
  extraCards: InventionCard[] | null
  /** A token is available and has not been gambled on this chest yet. */
  canGamble: boolean
}

const toCards = (ids: readonly string[]): InventionCard[] =>
  ids.map((id) => cardById(id)).filter((c): c is InventionCard => c !== undefined)

/** Same view for the player and for spectators (who rebuild the state from frames). */
export function chestView(opening: GameState['chestOpening'], tokens: number): HudChest | null {
  if (!opening) return null
  return {
    cards: toCards(opening.cardIds),
    extraCards: opening.gamble ? toCards(opening.gamble.cardIds) : null,
    canGamble: tokens > 0 && !opening.gamble,
  }
}

export interface Hud {
  level: number
  hp: number
  maxHp: number
  status: GameStatus
  /** Chrono, in whole seconds (ms). */
  elapsed: number
  /** Cards collected during this run, out of `totalCards`. */
  cards: number
  totalCards: number
  completed: boolean
  effects: HudEffect[]
  chestsLeft: number
  monstersLeft: number
  defeated: number
  combat: HudCombat | null
  chest: HudChest | null
  tokens: number
}

export interface GameMessage {
  id: number
  text: string
  tone: MessageTone
}

export type ScoreStatus =
  | { state: 'idle' }
  | { state: 'sending' }
  | { state: 'sent'; result: ScoreCreated }
  | { state: 'error' }

/**
 * What a hook is told about:
 * - start: a new run began (state is the new game);
 * - tick: after every frame of a running game (~60/s), once the state has been updated;
 * - level: the player reached a new level;
 * - gameover: the run just ended: full collection (state.completed) or out of hearts;
 * - quit: the player went back to the start screen (state is the game that was left).
 */
export type GameHookEvent =
  | { type: 'start'; playerName: string }
  | { type: 'tick'; now: number }
  | { type: 'level'; level: number }
  | { type: 'gameover' }
  | { type: 'quit' }

/** Read the state, never mutate it: the engine owns it. */
export type GameHook = (state: Readonly<GameState>, event: GameHookEvent) => void

function snapshot(state: GameState): Hud {
  const card = state.combat ? cardById(state.combat.cardId) : undefined
  return {
    level: state.level,
    hp: state.hp,
    maxHp: MAX_HP,
    status: state.status,
    // Whole seconds only, so the HUD re-renders once per second
    elapsed: Math.floor(state.elapsed / 1000) * 1000,
    cards: state.owned.size,
    totalCards: CARDS.length,
    completed: state.completed,
    effects: state.effects.map((e) => ({
      ...EFFECTS[e.id],
      secondsLeft: Math.ceil((e.until - state.time) / 1000),
    })),
    chestsLeft: state.chests.filter((c) => !c.opened).length,
    monstersLeft: state.monsters.length,
    defeated: state.defeated,
    combat:
      state.combat && card
        ? { card, options: state.combat.options, answer: state.combat.answer }
        : null,
    chest: chestView(state.chestOpening, state.tokens),
    tokens: state.tokens,
  }
}

/**
 * The running game. The raw engine state is deliberately not reactive (it changes every frame);
 * components read `hud`, other code can follow the game with `onGame`.
 */
export const useGameStore = defineStore('game', () => {
  const collection = useCollectionStore()
  /** Raw engine state; its content is not reactive, only the replacement of the whole game is. */
  const state = shallowRef<GameState | null>(null)
  const playerName = ref('')
  const hud = shallowRef<Hud | null>(null)
  const messages = ref<GameMessage[]>([])
  const scoreStatus = shallowRef<ScoreStatus>({ state: 'idle' })
  const hooks = new Set<GameHook>()
  let hudKey = ''
  let messageId = 0

  /** Subscribes to the game; returns the unsubscribe function. */
  function onGame(hook: GameHook): () => void {
    hooks.add(hook)
    return () => hooks.delete(hook)
  }

  function emit(game: GameState, event: GameHookEvent): void {
    for (const hook of hooks) {
      try {
        hook(game, event)
      } catch (err) {
        console.error('Game hook failed', err)
      }
    }
  }

  function flushEvents(game: GameState): void {
    for (const event of game.events) {
      if (event.type === 'card') collection.add(event.cardId)
      else
        messages.value = [{ id: messageId++, ...event }, ...messages.value].slice(0, MAX_MESSAGES)
    }
    game.events = []
  }

  function refreshHud(game: GameState): void {
    const next = snapshot(game)
    const nextKey = JSON.stringify(next)
    if (nextKey !== hudKey) {
      hudKey = nextKey
      hud.value = next
    }
  }

  function submit(game: GameState): void {
    scoreStatus.value = { state: 'sending' }
    submitScore({
      name: playerName.value,
      cards: game.owned.size,
      completed: game.completed,
      level: game.level,
      defeated: game.defeated,
      durationMs: Math.round(game.elapsed),
    })
      .then((result) => {
        if (state.value === game) scoreStatus.value = { state: 'sent', result }
      })
      .catch(() => {
        if (state.value === game) scoreStatus.value = { state: 'error' }
      })
  }

  /** Runs `change` on the game, then publishes what it caused. */
  function apply(game: GameState, change: () => void): void {
    const level = game.level
    const wasOver = game.status === 'gameover'
    change()
    flushEvents(game)
    refreshHud(game)
    if (game.level !== level) emit(game, { type: 'level', level: game.level })
    if (!wasOver && game.status === 'gameover') {
      submit(game)
      emit(game, { type: 'gameover' })
    }
  }

  /** Starts a run under the given leaderboard name; `options` can swap the chest rewards. */
  function start(name: string, options: GameOptions = {}): void {
    // Every run starts from an empty collection: the museum keeps the cards across runs
    // Monsters may also ask about the museum's cards
    const game = markRaw(
      createGame(createRng(Date.now()), [], { known: collection.owned, ...options }),
    )
    playerName.value = name
    state.value = game
    messages.value = []
    scoreStatus.value = { state: 'idle' }
    flushEvents(game)
    refreshHud(game)
    emit(game, { type: 'start', playerName: name })
  }

  /** Advances the game by one frame; called by the game loop. */
  function step(dt: number, input: MoveInput, now: number): void {
    const game = state.value
    if (!game) return
    apply(game, () => update(game, dt, input))
    emit(game, { type: 'tick', now })
  }

  function answer(year: number): void {
    const game = state.value
    if (game) apply(game, () => answerCombat(game, year))
  }

  function closeFight(): void {
    const game = state.value
    if (game) apply(game, () => closeCombat(game))
  }

  /** Spends a token on the chest being shown. */
  function gamble(): void {
    const game = state.value
    if (game) apply(game, () => gambleChest(game))
  }

  function closeChestView(): void {
    const game = state.value
    if (game) apply(game, () => closeChest(game))
  }

  /** Back to the start screen. */
  function quit(): void {
    const game = state.value
    state.value = null
    hud.value = null
    hudKey = ''
    messages.value = []
    if (game) emit(game, { type: 'quit' })
  }

  return {
    state,
    playerName,
    hud,
    messages,
    scoreStatus,
    onGame,
    start,
    step,
    answer,
    closeFight,
    gamble,
    closeChest: closeChestView,
    quit,
  }
})
