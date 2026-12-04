import { describe, expect, it } from 'vitest'
import { CARDS, REAL_CARDS, cardById } from '@/game/cards'
import {
  MAX_HP,
  answerCombat,
  applyEffect,
  closeChest,
  closeCombat,
  createGame,
  distances,
  gambleChest,
  isWall,
  levelConfig,
  startCombat,
  still,
  tryMove,
  update,
  visualPos,
  type Direction,
  type GameState,
  type Monster,
} from '@/game/engine'
import type { ChestGamble, ChestOpener } from '@/game/chests'
import { createRng } from '@/game/rng'

const DIRS: Direction[] = ['up', 'down', 'left', 'right']
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const

function newGame(seed = 1, owned: string[] = []): GameState {
  const state = createGame(createRng(seed), owned)
  // Keep tests deterministic: no monster wandering into the player
  state.monsters = []
  state.events = []
  return state
}

const target = (s: GameState, d: Direction) => ({
  x: s.player.x + DELTA[d][0],
  y: s.player.y + DELTA[d][1],
})
const openDir = (s: GameState) => DIRS.find((d) => !isWall(s.maze, target(s, d))) as Direction
const wallDir = (s: GameState) => DIRS.find((d) => isWall(s.maze, target(s, d))) as Direction

function clearTile(s: GameState, x: number, y: number): void {
  s.chests = s.chests.filter((c) => c.pos.x !== x || c.pos.y !== y)
  s.portals = s.portals.filter((p) => p.pos.x !== x || p.pos.y !== y)
  if (s.exit.x === x && s.exit.y === y) s.exit = { x: -1, y: -1 }
}

describe('cards', () => {
  it('have unique ids and years between 2006 and 2046', () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length)
    for (const card of CARDS) {
      expect(card.year).toBeGreaterThanOrEqual(2006)
      expect(card.year).toBeLessThanOrEqual(2046)
    }
    expect(CARDS.filter((c) => c.era === 'real' && c.year > 2025)).toEqual([])
  })
})

describe('createGame', () => {
  it('places every entity on a distinct open tile, all reachable', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createGame(createRng(seed))
      const all = [s.player, s.exit, ...s.chests.map((c) => c.pos), ...s.portals.map((p) => p.pos)]
      all.push(...s.monsters.map((m) => m.pos))
      expect(new Set(all.map((p) => `${p.x},${p.y}`)).size).toBe(all.length)
      const dist = distances(s.maze, s.player)
      for (const p of all) expect(dist[p.y]?.[p.x]).toBeLessThan(Infinity)
      expect(s.chests).toHaveLength(levelConfig(1).chests)
    }
  })

  it('starts with the player tile seen', () => {
    const s = newGame()
    expect(s.seen[s.player.y]?.[s.player.x]).toBe(true)
  })
})

describe('movement', () => {
  it('moves into corridors but not into walls', () => {
    const s = newGame()
    const start = { ...s.player }
    expect(tryMove(s, wallDir(s))).toBe(false)
    expect(s.player).toEqual(start)

    const dir = openDir(s)
    const next = target(s, dir)
    clearTile(s, next.x, next.y)
    expect(tryMove(s, dir)).toBe(true)
    expect(s.player).toEqual(next)
  })

  it('throttles moves with the move delay', () => {
    const s = newGame()
    const dir = openDir(s)
    const next = target(s, dir)
    clearTile(s, next.x, next.y)
    update(s, 16, dir)
    expect(s.player).toEqual(next)
    const after = { ...s.player }
    update(s, 16, dir)
    expect(s.player).toEqual(after)
  })

  it('inverts the controls under the inverted effect', () => {
    const s = newGame()
    applyEffect(s, 'inverted')
    const dir = openDir(s)
    const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' } as const
    const next = target(s, dir)
    clearTile(s, next.x, next.y)
    update(s, 16, opposite[dir])
    expect(s.player).toEqual(next)
  })
})

/** Puts the player next to `pos`, then walks onto it through the engine. */
function enter(s: GameState, pos: { x: number; y: number }): void {
  const back = { up: 'down', down: 'up', left: 'right', right: 'left' } as const
  const dir = DIRS.find(
    (d) => !isWall(s.maze, { x: pos.x + DELTA[d][0], y: pos.y + DELTA[d][1] }),
  ) as Direction
  s.player = { x: pos.x + DELTA[dir][0], y: pos.y + DELTA[dir][1] }
  clearTile(s, s.player.x, s.player.y)
  expect(tryMove(s, back[dir])).toBe(true)
}

describe('chests', () => {
  it('gives a card not yet owned', () => {
    const s = newGame(3, ['crispr'])
    const chest = s.chests[0]
    if (!chest) throw new Error('no chest')
    enter(s, chest.pos)
    const event = s.events.find((e) => e.type === 'card')
    expect(event?.type === 'card' && event.cardId).toBeTruthy()
    expect(event?.type === 'card' && event.cardId).not.toBe('crispr')
    expect(chest.opened).toBe(true)
    expect(s.owned.size).toBe(2)
  })

  it('heals once the collection is complete', () => {
    const s = newGame(
      4,
      CARDS.map((c) => c.id),
    )
    s.hp = 1
    const chest = s.chests[0]
    if (!chest) throw new Error('no chest')
    enter(s, chest.pos)
    expect(s.hp).toBe(2)
    expect(s.events.some((e) => e.type === 'card')).toBe(false)
  })
})

describe('chest opening and gamble', () => {
  /** A gamble that always wins the given number of missing cards. */
  const winning =
    (count: number): ChestGamble =>
    (state, _chest, actions) => {
      for (const card of CARDS.filter((c) => !state.owned.has(c.id)).slice(0, count)) {
        actions.giveCard(card.id)
      }
    }

  function openFirstChest(gamble?: ChestGamble, owned: string[] = []): GameState {
    const s = createGame(createRng(3), owned, { chestGamble: gamble })
    s.monsters = []
    const chest = s.chests[0]
    if (!chest) throw new Error('no chest')
    enter(s, chest.pos)
    return s
  }

  it('shows the chest and pauses the chrono until it is closed', () => {
    const s = openFirstChest()
    expect(s.status).toBe('chest')
    expect(s.chestOpening?.cardIds).toHaveLength(1)
    const elapsed = s.elapsed
    update(s, 1000, null)
    expect(s.elapsed).toBe(elapsed)
    closeChest(s)
    expect(s.status).toBe('playing')
    expect(s.chestOpening).toBeNull()
  })

  it('needs a token to gamble', () => {
    const s = openFirstChest(winning(2))
    expect(gambleChest(s)).toBe(false)
    expect(s.owned.size).toBe(1)
  })

  it('spends a token for the extra cards, once per chest', () => {
    const s = openFirstChest(winning(2))
    s.tokens = 2
    expect(gambleChest(s)).toBe(true)
    expect(s.tokens).toBe(1)
    expect(s.owned.size).toBe(3)
    expect(s.chestOpening?.gamble?.cardIds).toHaveLength(2)
    expect(gambleChest(s)).toBe(false)
    expect(s.tokens).toBe(1)
  })

  it('can lose the gamble', () => {
    const s = openFirstChest(winning(0))
    s.tokens = 1
    expect(gambleChest(s)).toBe(true)
    expect(s.tokens).toBe(0)
    expect(s.chestOpening?.gamble?.cardIds).toEqual([])
  })

  it('gives 0 to 2 extra cards with the default gamble', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createGame(createRng(seed), [])
      s.monsters = []
      const chest = s.chests[0]
      if (!chest) throw new Error('no chest')
      enter(s, chest.pos)
      s.tokens = 1
      gambleChest(s)
      const won = s.chestOpening?.gamble?.cardIds.length ?? -1
      expect(won).toBeGreaterThanOrEqual(0)
      expect(won).toBeLessThanOrEqual(2)
      expect(s.owned.size).toBe(1 + won)
    }
  })

  it('ends the run on closing when the gamble completes the collection', () => {
    const s = openFirstChest(
      winning(2),
      CARDS.slice(3).map((c) => c.id),
    )
    expect(s.status).toBe('chest')
    s.tokens = 1
    gambleChest(s)
    closeChest(s)
    expect(s.status).toBe('gameover')
    expect(s.completed).toBe(true)
  })
})

describe('exit', () => {
  it('leads to a bigger next level', () => {
    const s = newGame()
    const before = s.maze.size.x
    enter(s, s.exit)
    expect(s.level).toBe(2)
    expect(s.maze.size.x).toBeGreaterThan(before)
  })
})

describe('effects', () => {
  it('expire after their duration', () => {
    const s = newGame()
    applyEffect(s, 'speed')
    expect(s.effects).toHaveLength(1)
    update(s, 10_001, null)
    expect(s.effects).toHaveLength(0)
  })

  it('speed and slow cancel each other', () => {
    const s = newGame()
    applyEffect(s, 'slow')
    applyEffect(s, 'speed')
    expect(s.effects.map((e) => e.id)).toEqual(['speed'])
  })

  it('blind shrinks the vision', () => {
    const s = newGame()
    const count = (g: boolean[][]) => g.flat().filter(Boolean).length
    const normal = count(s.visible)
    applyEffect(s, 'blind')
    update(s, 1, null)
    expect(count(s.visible)).toBeLessThan(normal)
  })

  it('reveal shows the whole maze', () => {
    const s = newGame()
    applyEffect(s, 'reveal')
    update(s, 1, null)
    expect(s.visible.flat().every(Boolean)).toBe(true)
  })

  it('heal never exceeds the max', () => {
    const s = newGame()
    s.hp = MAX_HP
    applyEffect(s, 'heal')
    expect(s.hp).toBe(MAX_HP)
  })

  it('teleport moves the player to another open tile', () => {
    const s = newGame()
    const start = { ...s.player }
    applyEffect(s, 'teleport')
    expect(s.player).not.toEqual(start)
    expect(isWall(s.maze, s.player)).toBe(false)
  })
})

describe('combat', () => {
  function fight(seed = 5, owned = ['crispr']): { s: GameState; monster: Monster } {
    const s = newGame(seed, owned)
    const monster: Monster = {
      id: 99,
      pos: target(s, openDir(s)),
      glide: still(target(s, openDir(s))),
      nextMoveAt: Infinity,
    }
    s.monsters = [monster]
    tryMove(s, openDir(s))
    return { s, monster }
  }

  it('starts when walking into a monster, and pauses the game', () => {
    const { s } = fight()
    expect(s.status).toBe('combat')
    expect(s.combat?.options).toHaveLength(3)
    const time = s.time
    update(s, 1000, null)
    expect(s.time).toBe(time)
  })

  it('removes the monster on a right answer', () => {
    const { s } = fight()
    const year = cardById(s.combat?.cardId ?? '')?.year ?? 0
    expect(s.combat?.options).toContain(year)
    expect(answerCombat(s, year)).toBe(true)
    closeCombat(s)
    expect(s.monsters).toHaveLength(0)
    expect(s.status).toBe('playing')
    expect(s.tokens).toBe(1)
  })

  it('only asks about real cards already collected', () => {
    const real = REAL_CARDS.slice(0, 3).map((c) => c.id)
    const prospective = CARDS.filter((c) => c.era === 'prospective').map((c) => c.id)
    for (let seed = 1; seed <= 20; seed++) {
      const { s } = fight(seed, [...real, ...prospective])
      expect(real).toContain(s.combat?.cardId)
    }
  })

  it('lets the monster flee when no real card is owned', () => {
    const prospective = CARDS.filter((c) => c.era === 'prospective').map((c) => c.id)
    for (const owned of [[], prospective]) {
      const hp = newGame(5).hp
      const { s, monster } = fight(5, owned)
      expect(s.status).toBe('playing')
      expect(s.combat).toBeNull()
      expect(s.hp).toBe(hp)
      // It reappears elsewhere instead of disappearing
      expect(s.monsters).toEqual([monster])
      expect(distances(s.maze, s.player)[monster.pos.y]?.[monster.pos.x]).toBeGreaterThan(1)
      expect(s.events[s.events.length - 1]).toMatchObject({ type: 'message', tone: 'good' })
    }
  })

  it('also asks about real cards of the museum', () => {
    const s = createGame(createRng(5), [], { known: ['crispr'] })
    s.monsters = []
    const monster: Monster = {
      id: 99,
      pos: target(s, openDir(s)),
      glide: still(target(s, openDir(s))),
      nextMoveAt: Infinity,
    }
    s.monsters = [monster]
    tryMove(s, openDir(s))
    expect(s.status).toBe('combat')
    expect(s.combat?.cardId).toBe('crispr')
  })

  it('costs a heart on a wrong answer, and ends the game at zero', () => {
    const { s } = fight()
    s.hp = 1
    const year = cardById(s.combat?.cardId ?? '')?.year
    const wrong = s.combat?.options.find((y) => y !== year) ?? 0
    expect(answerCombat(s, wrong)).toBe(false)
    expect(s.hp).toBe(0)
    closeCombat(s)
    expect(s.status).toBe('gameover')
  })

  it('ignores a second answer', () => {
    const { s, monster } = fight()
    startCombat(s, monster)
    const year = cardById(s.combat?.cardId ?? '')?.year ?? 0
    answerCombat(s, year)
    expect(answerCombat(s, year)).toBe(false)
  })
})

describe('chrono and victory', () => {
  it('counts the run time, combats included, and never ends the game on time', () => {
    const s = newGame()
    update(s, 1000, null)
    s.status = 'combat'
    update(s, 3_600_000, null)
    expect(s.elapsed).toBe(3_601_000)
    expect(s.status).toBe('combat')
  })

  it('stops once the game is over', () => {
    const s = newGame()
    s.status = 'gameover'
    update(s, 1000, null)
    expect(s.elapsed).toBe(0)
  })

  it('wins the run as soon as the last card is collected', () => {
    const missing = CARDS[0]?.id ?? ''
    const s = newGame(
      9,
      CARDS.slice(1).map((c) => c.id),
    )
    update(s, 5000, null)
    const chest = s.chests[0]
    if (!chest) throw new Error('no chest')
    enter(s, chest.pos)
    expect(s.owned.has(missing)).toBe(true)
    expect(s.status).toBe('gameover')
    expect(s.completed).toBe(true)
    expect(s.events).toContainEqual({
      type: 'message',
      text: 'Collection complète en 0:05 !',
      tone: 'good',
    })
  })
})

describe('smooth movement', () => {
  it('glides the player between tiles over the move delay', () => {
    const s = newGame()
    const from = { ...s.player }
    const dir = openDir(s)
    const to = target(s, dir)
    clearTile(s, to.x, to.y)
    update(s, 16, dir)
    expect(s.player).toEqual(to)
    const delay = s.playerGlide.duration
    expect(visualPos(s.player, s.playerGlide, s.time)).toEqual(from)
    const half = visualPos(s.player, s.playerGlide, s.time + delay / 2)
    expect(half.x).toBeCloseTo((from.x + to.x) / 2)
    expect(half.y).toBeCloseTo((from.y + to.y) / 2)
    expect(visualPos(s.player, s.playerGlide, s.time + delay)).toEqual(to)
  })

  it('chains steps without a gap while a key is held', () => {
    const s = newGame()
    const dir = openDir(s)
    const next = target(s, dir)
    clearTile(s, next.x, next.y)
    update(s, 16, dir)
    const end = s.nextMoveAt
    // The next frame lands a bit after the step ended: the new step starts at the exact end
    s.time = end + 10
    const back = { up: 'down', down: 'up', left: 'right', right: 'left' } as const
    update(s, 0, back[dir])
    expect(s.playerGlide.start).toBe(end)
  })

  it('does not glide on teleport', () => {
    const s = newGame()
    applyEffect(s, 'teleport')
    expect(visualPos(s.player, s.playerGlide, s.time)).toEqual(s.player)
  })
})

describe('multi-input', () => {
  it('falls back to an older held key when the newest one hits a wall', () => {
    const s = newGame()
    const open = openDir(s)
    const next = target(s, open)
    clearTile(s, next.x, next.y)
    update(s, 16, [wallDir(s), open])
    expect(s.player).toEqual(next)
  })

  it('prefers the most recent key when both lead somewhere', () => {
    const s = newGame()
    const opens = DIRS.filter((d) => !isWall(s.maze, target(s, d)))
    if (opens.length < 2) {
      // Dead end: walk out first so that two directions are open
      tryMove(s, opens[0] as Direction)
    }
    const [first, second] = DIRS.filter((d) => !isWall(s.maze, target(s, d)))
    const next = target(s, second as Direction)
    clearTile(s, next.x, next.y)
    s.nextMoveAt = 0
    update(s, 1000, [second as Direction, first as Direction])
    expect(s.player).toEqual(next)
  })

  it('does not move when every held key hits a wall', () => {
    const s = newGame()
    const start = { ...s.player }
    const walls = DIRS.filter((d) => isWall(s.maze, target(s, d)))
    update(s, 16, walls)
    expect(s.player).toEqual(start)
  })
})

describe('chest opener', () => {
  it('can be swapped to change the rewards', () => {
    const opener: ChestOpener = (_state, _chest, actions) => {
      actions.giveCard('crispr')
      actions.heal(2)
      actions.message('Custom chest', 'info')
    }
    const s = createGame(createRng(3), [], { chestOpener: opener })
    s.monsters = []
    s.events = []
    s.hp = 1
    const chest = s.chests[0]
    if (!chest) throw new Error('no chest')
    enter(s, chest.pos)
    expect(chest.opened).toBe(true)
    expect(s.chestsOpened).toBe(1)
    expect(s.hp).toBe(3)
    expect(s.events).toContainEqual({ type: 'card', cardId: 'crispr' })
    expect(s.events).toContainEqual({ type: 'message', text: 'Custom chest', tone: 'info' })
  })

  it('ignores unknown or already owned cards', () => {
    const opener: ChestOpener = (_state, _chest, actions) => {
      actions.giveCard('not-a-card')
      actions.giveCard('crispr')
    }
    const s = createGame(createRng(3), ['crispr'], { chestOpener: opener })
    s.monsters = []
    s.events = []
    const chest = s.chests[0]
    if (!chest) throw new Error('no chest')
    enter(s, chest.pos)
    expect(s.events.some((e) => e.type === 'card')).toBe(false)
  })
})
