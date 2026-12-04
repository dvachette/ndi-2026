import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { cardById } from '@/game/cards'
import { startCombat } from '@/game/engine'
import { useGameStore, type GameHookEvent } from '@/stores/game'

/** Ends the run the only way it can end: a lost combat on the last heart. */
function loseLastHeart(game: ReturnType<typeof useGameStore>): void {
  const state = game.state
  if (!state) throw new Error('no game')
  state.hp = 1
  // Monsters only ask about real cards already collected
  state.owned.add('crispr')
  state.monsters = [
    {
      id: 1,
      pos: state.player,
      glide: { from: state.player, start: 0, duration: 0 },
      nextMoveAt: Infinity,
    },
  ]
  startCombat(state, state.monsters[0]!)
  const year = cardById(state.combat?.cardId ?? '')?.year
  game.answer(state.combat?.options.find((y) => y !== year) ?? 0)
  game.closeFight()
}

describe('game store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response(JSON.stringify({ entry: { id: 1 }, rank: 1 }), { status: 201 }),
        ),
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('notifies hooks of the game lifecycle', () => {
    const game = useGameStore()
    const events: GameHookEvent['type'][] = []
    const off = game.onGame((_state, event) => events.push(event.type))

    game.start('Ada')
    game.step(16, null, 16)
    loseLastHeart(game)
    game.step(16, null, 32)
    game.quit()
    off()
    game.start('Ada')

    expect(events).toEqual(['start', 'tick', 'gameover', 'tick', 'quit'])
  })

  it('submits the score once when the game ends', () => {
    const game = useGameStore()
    game.start('Ada')
    loseLastHeart(game)
    game.step(16, null, 32)
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(game.scoreStatus.state).toBe('sending')
  })

  it('keeps a failing hook from breaking the game', () => {
    const game = useGameStore()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    game.onGame(() => {
      throw new Error('boom')
    })
    game.start('Ada')
    expect(game.hud?.level).toBe(1)
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })
})
