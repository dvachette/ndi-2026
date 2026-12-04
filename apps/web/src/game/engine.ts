// Pure game logic: no DOM, no Vue. The view feeds it time and input, then renders the state.
import { MazeGenerator, type Maze, type Vec2D } from '@ndi-2026/shared'
import { CARDS, REAL_CARDS, cardById } from './cards'
import {
  drawNewCard,
  gambleExtraCards,
  type ChestActions,
  type ChestGamble,
  type ChestOpener,
} from './chests'
import { EFFECTS, EFFECT_IDS, type EffectId } from './effects'
import { formatDuration } from './format'
import { pick, randomInt, shuffle, type Rng } from './rng'

/** A tile of the maze matrix: x = column, y = row. */
export type Pos = Vec2D
export type Direction = 'up' | 'down' | 'left' | 'right'

export const START_HP = 3
export const MAX_HP = 5
export const BASE_MOVE_DELAY = 120
export const MONSTER_MOVE_DELAY = 600
export const BASE_VISION = 5
export const BLIND_VISION = 1
const CHASE_RANGE = 8
const MONSTER_SAFE_DISTANCE = 8
const MONSTER_GLIDE_MS = 300
/** A key held down chains steps without a gap if the next one starts within this delay. */
const CHAIN_TOLERANCE_MS = 50
const COMBAT_YEARS = { min: 2006, max: 2025 }

const DELTAS: Record<Direction, Pos> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}
const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
}
const STEPS = Object.values(DELTAS)

export interface Chest {
  pos: Pos
  opened: boolean
}

export interface Portal {
  pos: Pos
  effect: EffectId
  used: boolean
}

/** A step between two tiles, animated by the renderer; the logic is already on the new tile. */
export interface Glide {
  from: Pos
  start: number
  duration: number
}

export const still = (pos: Pos): Glide => ({ from: pos, start: 0, duration: 0 })

/** Where to draw an entity at game time `time`: between its previous tile and its tile. */
export function visualPos(pos: Pos, glide: Glide, time: number): Pos {
  if (glide.duration <= 0) return pos
  const t = Math.min(1, Math.max(0, (time - glide.start) / glide.duration))
  return {
    x: glide.from.x + (pos.x - glide.from.x) * t,
    y: glide.from.y + (pos.y - glide.from.y) * t,
  }
}

export interface Monster {
  id: number
  pos: Pos
  glide: Glide
  nextMoveAt: number
}

export interface ActiveEffect {
  id: EffectId
  /** Game time (ms) at which the effect ends. */
  until: number
}

export interface Combat {
  monsterId: number
  cardId: string
  options: number[]
  answer: number | null
}

export type MessageTone = 'good' | 'bad' | 'info'

export type GameEvent =
  { type: 'card'; cardId: string } | { type: 'message'; text: string; tone: MessageTone }

export type GameStatus = 'playing' | 'combat' | 'chest' | 'gameover'

/** A chest being shown to the player (status 'chest'): its cards, and the gamble if any. */
export interface ChestOpening {
  pos: Pos
  /** Cards the chest gave. */
  cardIds: string[]
  /** null until a token is gambled; then the extra cards it won (possibly none). */
  gamble: { cardIds: string[] } | null
}

export interface GameState {
  rng: Rng
  level: number
  maze: Maze
  player: Pos
  playerGlide: Glide
  exit: Pos
  chests: Chest[]
  portals: Portal[]
  monsters: Monster[]
  hp: number
  effects: ActiveEffect[]
  /** Tiles the player has already seen (dimmed when out of sight). */
  seen: boolean[][]
  /** Tiles in sight right now. */
  visible: boolean[][]
  /** Game time in ms; stops during combat. */
  time: number
  /** Chrono: real duration of the run in ms, combats included. */
  elapsed: number
  nextMoveAt: number
  status: GameStatus
  /** The run ended with every card collected. */
  completed: boolean
  combat: Combat | null
  chestOpening: ChestOpening | null
  /** Cards collected during this run: the goal is to get them all, as fast as possible. */
  owned: Set<string>
  /** Cards of the museum (found in earlier runs): monsters may ask about them too. */
  known: Set<string>
  /** Decides what a chest gives (see chests.ts). */
  chestOpener: ChestOpener
  /** Decides what gambling a token on a chest adds (see chests.ts). */
  chestGamble: ChestGamble
  defeated: number
  /** Won by beating monsters; one token gambles an open chest for 0 to 2 extra cards. */
  tokens: number
  chestsOpened: number
  /** Drained by the view after each update. */
  events: GameEvent[]
}

export function levelConfig(level: number) {
  return {
    cells: { x: Math.min(12 + 3 * level, 45), y: Math.min(8 + 2 * level, 30) },
    // Enough chests to complete the collection in about four levels
    chests: 4 + 2 * level,
    portals: 2 + level,
    monsters: 1 + level,
  }
}

export const samePos = (a: Pos, b: Pos): boolean => a.x === b.x && a.y === b.y
const add = (a: Pos, b: Pos): Pos => ({ x: a.x + b.x, y: a.y + b.y })
const manhattan = (a: Pos, b: Pos): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const key = (p: Pos): string => `${p.x},${p.y}`

export function isWall(maze: Maze, p: Pos): boolean {
  return maze.matrix[p.y]?.[p.x] ?? true
}

function grid<T>(maze: Maze, value: T): T[][] {
  return maze.matrix.map((row) => row.map(() => value))
}

function openNeighbors(maze: Maze, p: Pos): Pos[] {
  return STEPS.map((d) => add(p, d)).filter((n) => !isWall(maze, n))
}

/** Walking distance from `from` to every open tile (Infinity when unreachable). */
export function distances(maze: Maze, from: Pos): number[][] {
  const dist = grid(maze, Infinity)
  const queue: Pos[] = [from]
  const set = (p: Pos, d: number) => {
    const row = dist[p.y]
    if (row) row[p.x] = d
  }
  const get = (p: Pos) => dist[p.y]?.[p.x] ?? Infinity
  set(from, 0)
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i] as Pos
    for (const n of openNeighbors(maze, p)) {
      if (get(n) === Infinity) {
        set(n, get(p) + 1)
        queue.push(n)
      }
    }
  }
  return dist
}

/** Centers of the maze cells (odd row and column). */
function cellsOf(maze: Maze): Pos[] {
  const cells: Pos[] = []
  for (let y = 0; y < maze.size.y; y++) {
    for (let x = 0; x < maze.size.x; x++) cells.push({ x: 2 * x + 1, y: 2 * y + 1 })
  }
  return cells
}

type LevelLayout = Pick<
  GameState,
  | 'maze'
  | 'player'
  | 'playerGlide'
  | 'exit'
  | 'chests'
  | 'portals'
  | 'monsters'
  | 'seen'
  | 'visible'
>

export function buildLevel(level: number, rng: Rng, time = 0): LevelLayout {
  const cfg = levelConfig(level)
  const maze = new MazeGenerator(cfg.cells, 'NONE', 'NONE', rng).generate()
  const cells = cellsOf(maze)
  const player = pick(rng, cells) as Pos
  const dist = distances(maze, player)
  const distTo = (p: Pos) => dist[p.y]?.[p.x] ?? Infinity
  // The exit is as far as possible from the start
  const exit = cells.reduce((far, c) => (distTo(c) > distTo(far) ? c : far), player)

  const occupied = new Set([key(player), key(exit)])
  const take = (candidates: Pos[], count: number): Pos[] => {
    const picked: Pos[] = []
    for (const c of candidates) {
      if (picked.length >= count) break
      if (occupied.has(key(c))) continue
      occupied.add(key(c))
      picked.push(c)
    }
    return picked
  }

  // Chests go to dead ends first: exploring them is rewarded
  const isDeadEnd = (c: Pos) => openNeighbors(maze, c).length === 1
  const chests = take(
    [...shuffle(rng, cells.filter(isDeadEnd)), ...shuffle(rng, cells)],
    cfg.chests,
  ).map((pos) => ({ pos, opened: false }))
  const portals = take(shuffle(rng, cells), cfg.portals).map((pos) => ({
    pos,
    effect: pick(rng, EFFECT_IDS) as EffectId,
    used: false,
  }))
  const monsters = take(
    shuffle(
      rng,
      cells.filter((c) => distTo(c) >= MONSTER_SAFE_DISTANCE),
    ),
    cfg.monsters,
  ).map((pos, id) => ({ id, pos, glide: still(pos), nextMoveAt: time + MONSTER_MOVE_DELAY * 2 }))

  return {
    maze,
    player,
    playerGlide: still(player),
    exit,
    chests,
    portals,
    monsters,
    seen: grid(maze, false),
    visible: grid(maze, false),
  }
}

export interface GameOptions {
  /** What chests give; drawNewCard by default. */
  chestOpener?: ChestOpener
  /** What gambling a token adds; gambleExtraCards by default. */
  chestGamble?: ChestGamble
  /** Museum cards (earlier runs): they do not count for the run, but monsters may ask about them. */
  known?: Iterable<string>
}

export function createGame(
  rng: Rng,
  owned: Iterable<string> = [],
  options: GameOptions = {},
): GameState {
  const state: GameState = {
    ...buildLevel(1, rng),
    rng,
    level: 1,
    hp: START_HP,
    effects: [],
    time: 0,
    elapsed: 0,
    nextMoveAt: 0,
    status: 'playing',
    completed: false,
    combat: null,
    owned: new Set(owned),
    known: new Set(options.known),
    chestOpener: options.chestOpener ?? drawNewCard,
    chestGamble: options.chestGamble ?? gambleExtraCards,
    defeated: 0,
    tokens: 0,
    chestOpening: null,
    chestsOpened: 0,
    events: [],
  }
  updateVisibility(state)
  message(state, 'Trouvez les coffres et rejoignez la sortie dorée.', 'info')
  return state
}

function message(state: GameState, text: string, tone: MessageTone): void {
  state.events.push({ type: 'message', text, tone })
}

export function hasEffect(state: GameState, id: EffectId): boolean {
  return state.effects.some((e) => e.id === id)
}

export function moveDelay(state: GameState): number {
  let delay = BASE_MOVE_DELAY
  if (hasEffect(state, 'speed')) delay *= 0.55
  if (hasEffect(state, 'slow')) delay *= 2
  return delay
}

export function visionRadius(state: GameState): number {
  if (hasEffect(state, 'reveal')) return Infinity
  return hasEffect(state, 'blind') ? BLIND_VISION : BASE_VISION
}

/** Lights the corridors reachable within the vision radius, plus the walls around them. */
export function updateVisibility(state: GameState): void {
  const { maze } = state
  const radius = visionRadius(state)
  state.visible = grid(maze, radius === Infinity)
  if (radius !== Infinity) {
    const dist = distances(maze, state.player)
    maze.matrix.forEach((row, y) => {
      row.forEach((wall, x) => {
        if (wall) return
        if ((dist[y]?.[x] ?? Infinity) > radius) return
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const line = state.visible[y + dy]
            if (line && x + dx >= 0 && x + dx < line.length) line[x + dx] = true
          }
        }
      })
    })
  }
  state.visible.forEach((row, y) =>
    row.forEach((on, x) => {
      const line = state.seen[y]
      if (on && line) line[x] = true
    }),
  )
}

/** Held directions, most recently pressed first; a single direction is accepted too. */
export type MoveInput = Direction | readonly Direction[] | null

/** Advances the game by `dt` ms with the directions currently held. */
export function update(state: GameState, dt: number, input: MoveInput): void {
  if (state.status === 'gameover') return
  // The chest animation does not cost speedrun time; combats do
  if (state.status !== 'chest') state.elapsed += dt
  if (state.status !== 'playing') return
  state.time += dt
  const before = state.effects.length
  state.effects = state.effects.filter((e) => e.until > state.time)
  let moved = state.effects.length !== before

  const wanted = input === null ? [] : typeof input === 'string' ? [input] : input
  // With several keys held, the most recent one that leads somewhere wins: holding
  // left + up walks left and turns up at the first opening instead of blocking on a wall
  const inverted = hasEffect(state, 'inverted')
  const dir = wanted
    .map((d) => (inverted ? OPPOSITE[d] : d))
    .find((d) => !isWall(state.maze, add(state.player, DELTAS[d])))
  if (dir && state.time >= state.nextMoveAt) {
    const delay = moveDelay(state)
    // Chained steps start exactly when the previous one ended, so holding a key glides smoothly
    const chained = state.nextMoveAt > 0 && state.time - state.nextMoveAt <= CHAIN_TOLERANCE_MS
    const start = chained ? state.nextMoveAt : state.time
    state.nextMoveAt = start + delay
    moved = tryMove(state, dir, start, delay) || moved
  }
  if (state.status === 'playing') moveMonsters(state)
  if (moved) updateVisibility(state)
}

/** Returns true when the player changed tile or level. */
export function tryMove(
  state: GameState,
  dir: Direction,
  start = state.time,
  duration = moveDelay(state),
): boolean {
  const target = add(state.player, DELTAS[dir])
  if (isWall(state.maze, target)) return false
  const monster = state.monsters.find((m) => samePos(m.pos, target))
  if (monster) {
    startCombat(state, monster)
    return false
  }
  state.playerGlide = { from: state.player, start, duration }
  state.player = target
  interact(state)
  return true
}

function interact(state: GameState): void {
  const here = state.player
  const chest = state.chests.find((c) => !c.opened && samePos(c.pos, here))
  if (chest) openChest(state, chest)

  const portal = state.portals.find((p) => !p.used && samePos(p.pos, here))
  if (portal) {
    portal.used = true
    applyEffect(state, portal.effect)
  }

  if (samePos(here, state.exit)) nextLevel(state)
}

/** What chest rewards may do; the ids of the cards given are pushed to `received`. */
function chestActions(state: GameState, received: string[]): ChestActions {
  return {
    giveCard(cardId) {
      if (state.owned.has(cardId) || !cardById(cardId)) return
      state.owned.add(cardId)
      received.push(cardId)
      state.events.push({ type: 'card', cardId })
    },
    heal(amount = 1) {
      state.hp = Math.min(MAX_HP, state.hp + amount)
    },
    message: (text, tone) => message(state, text, tone),
  }
}

/** Opens a chest and shows it (status 'chest') until closeChest; the last card ends the run. */
function openChest(state: GameState, chest: Chest): void {
  chest.opened = true
  state.chestsOpened += 1
  const received: string[] = []
  state.chestOpener(state, chest, chestActions(state, received))
  if (isCollectionComplete(state)) {
    endGame(state, true)
    return
  }
  state.status = 'chest'
  state.chestOpening = { pos: chest.pos, cardIds: received, gamble: null }
}

/** Spends a token on the chest being shown; returns false when not possible. */
export function gambleChest(state: GameState): boolean {
  const opening = state.chestOpening
  if (state.status !== 'chest' || !opening || opening.gamble || state.tokens < 1) return false
  const chest = state.chests.find((c) => samePos(c.pos, opening.pos))
  if (!chest) return false
  state.tokens -= 1
  const received: string[] = []
  state.chestGamble(state, chest, chestActions(state, received))
  opening.gamble = { cardIds: received }
  return true
}

/** Back to the maze after a chest; ends the run if the collection is now complete. */
export function closeChest(state: GameState): void {
  if (state.status !== 'chest') return
  state.chestOpening = null
  if (isCollectionComplete(state)) endGame(state, true)
  else state.status = 'playing'
}

export function isCollectionComplete(state: GameState): boolean {
  return CARDS.every((card) => state.owned.has(card.id))
}

export function applyEffect(state: GameState, id: EffectId): void {
  const def = EFFECTS[id]
  const tone = def.kind === 'bonus' ? 'good' : def.kind === 'malus' ? 'bad' : 'info'
  message(state, `Portail ${def.icon} ${def.label} : ${def.description}`, tone)

  if (id === 'heal') {
    state.hp = Math.min(MAX_HP, state.hp + 1)
    return
  }
  if (id === 'teleport') {
    const free = cellsOf(state.maze).filter(
      (c) =>
        !samePos(c, state.player) &&
        !samePos(c, state.exit) &&
        !state.monsters.some((m) => samePos(m.pos, c)),
    )
    state.player = pick(state.rng, free) ?? state.player
    state.playerGlide = still(state.player)
    updateVisibility(state)
    interact(state)
    return
  }
  // Speed and slow cancel each other
  const cancels: Partial<Record<EffectId, EffectId>> = { speed: 'slow', slow: 'speed' }
  state.effects = state.effects.filter((e) => e.id !== id && e.id !== cancels[id])
  state.effects.push({ id, until: state.time + def.durationMs })
  updateVisibility(state)
}

function nextLevel(state: GameState): void {
  state.level += 1
  Object.assign(state, buildLevel(state.level, state.rng, state.time))
  state.effects = []
  message(state, `Niveau ${state.level} : le labyrinthe s’agrandit…`, 'info')
}

function endGame(state: GameState, completed: boolean): void {
  state.status = 'gameover'
  state.completed = completed
  state.combat = null
  if (completed) {
    message(state, `Collection complète en ${formatDuration(state.elapsed)} !`, 'good')
  } else {
    message(state, 'Vous êtes à court de cœurs…', 'bad')
  }
}

function moveMonsters(state: GameState): void {
  if (hasEffect(state, 'freeze')) {
    for (const m of state.monsters) m.nextMoveAt = Math.max(m.nextMoveAt, state.time)
    return
  }
  for (const m of state.monsters) {
    if (state.time < m.nextMoveAt) continue
    const delay = MONSTER_MOVE_DELAY * (0.8 + state.rng() * 0.4)
    m.nextMoveAt = state.time + delay
    const options = openNeighbors(state.maze, m.pos).filter(
      (p) => !samePos(p, state.exit) && !state.monsters.some((o) => o !== m && samePos(o.pos, p)),
    )
    if (options.length === 0) continue
    const chase = manhattan(m.pos, state.player) <= CHASE_RANGE && state.rng() < 0.6
    const next = chase
      ? options.reduce((best, p) =>
          manhattan(p, state.player) < manhattan(best, state.player) ? p : best,
        )
      : (pick(state.rng, options) as Pos)
    m.glide = { from: m.pos, start: state.time, duration: Math.min(delay, MONSTER_GLIDE_MS) }
    m.pos = next
    if (samePos(next, state.player)) {
      startCombat(state, m)
      return
    }
  }
}

/** Monsters are fought with a quiz: date one of humanity's achievements. */
export function startCombat(state: GameState, monster: Monster): void {
  // Questions only on real (past) achievements the player already has: in this run or the museum
  const card = pick(
    state.rng,
    REAL_CARDS.filter((c) => state.owned.has(c.id) || state.known.has(c.id)),
  )
  if (!card) {
    message(
      state,
      'Vous avez de la chance : le monstre n’a rien à vous demander. Il s’enfuit !',
      'good',
    )
    retreat(state, monster)
    return
  }
  const years = new Set([card.year])
  while (years.size < 3) {
    const offset = randomInt(state.rng, 13) - 6
    years.add(Math.min(COMBAT_YEARS.max, Math.max(COMBAT_YEARS.min, card.year + offset)))
  }
  state.status = 'combat'
  state.combat = {
    monsterId: monster.id,
    cardId: card.id,
    options: [...years].sort((a, b) => a - b),
    answer: null,
  }
}

/** Records the answer and applies its outcome; returns whether it was right. */
export function answerCombat(state: GameState, year: number): boolean {
  const combat = state.combat
  if (!combat || combat.answer !== null) return false
  combat.answer = year
  const correct = cardById(combat.cardId)?.year === year
  if (correct) {
    state.monsters = state.monsters.filter((m) => m.id !== combat.monsterId)
    state.defeated += 1
    state.tokens += 1
    message(state, 'Bonne réponse : le monstre se dissipe ! +1 jeton', 'good')
    return true
  }

  state.hp -= 1
  message(state, 'Mauvaise réponse : vous perdez un cœur.', 'bad')
  const monster = state.monsters.find((m) => m.id === combat.monsterId)
  if (monster) retreat(state, monster)
  return false
}

/** Sends the monster far away so it does not attack again right away (or removes it). */
/** Sends the monster away: it reappears elsewhere, far from the player when the maze allows it. */
function retreat(state: GameState, monster: Monster): void {
  const dist = distances(state.maze, state.player)
  const distTo = (c: Pos) => dist[c.y]?.[c.x] ?? 0
  const free = cellsOf(state.maze).filter(
    (c) =>
      !samePos(c, state.player) &&
      !samePos(c, state.exit) &&
      !state.monsters.some((m) => m !== monster && samePos(m.pos, c)),
  )
  const far = free.filter((c) => distTo(c) >= MONSTER_SAFE_DISTANCE)
  // Small maze: the farthest free tile will do
  const to =
    pick(state.rng, far) ??
    free.reduce<Pos | undefined>(
      (best, c) => (!best || distTo(c) > distTo(best) ? c : best),
      undefined,
    )
  if (!to) return
  monster.pos = to
  monster.glide = still(to)
  monster.nextMoveAt = state.time + MONSTER_MOVE_DELAY * 2
}

export function closeCombat(state: GameState): void {
  if (state.combat?.answer == null) return
  state.combat = null
  if (state.hp <= 0) endGame(state, false)
  else state.status = 'playing'
}
