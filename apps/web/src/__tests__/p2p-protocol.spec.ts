import { describe, expect, it } from 'vitest'
import { createGame } from '@/game/engine'
import { createRng } from '@/game/rng'
import { toEnd, toFrame, toSnapshot, type GameMessage } from '@/p2p/protocol'

/** Ce que fait le DataChannel : JSON à l'envoi, JSON à la réception. */
const overTheWire = <T extends GameMessage>(message: T): T => JSON.parse(JSON.stringify(message))

describe('p2p protocol', () => {
  it('keeps everything needed to draw the game through JSON', () => {
    const game = createGame(createRng(1))
    const snapshot = overTheWire(toSnapshot(game, 0))

    expect(snapshot.type).toBe('snapshot')
    expect(snapshot.seq).toBe(0)
    expect(snapshot.maze).toEqual(game.maze)
    expect(snapshot.exit).toEqual(game.exit)
    expect(snapshot.player).toEqual(game.player)
    expect(snapshot.monsters).toEqual(game.monsters)
    expect(snapshot.chests).toEqual(game.chests)
    expect(snapshot.hp).toBe(game.hp)
    expect(snapshot.ownedCards).toEqual([])
  })

  it('sends no functions, no Set and no visibility grids', () => {
    const game = createGame(createRng(1))
    const snapshot = toSnapshot(game, 0) as unknown as Record<string, unknown>

    for (const field of ['rng', 'chestOpener', 'owned', 'seen', 'visible', 'events']) {
      expect(snapshot).not.toHaveProperty(field)
    }
  })

  it('keeps the maze out of frames', () => {
    const game = createGame(createRng(1))
    expect(toFrame(game, 1)).not.toHaveProperty('maze')
  })

  it('does not change once built, even if the game moves on', () => {
    const game = createGame(createRng(1))
    const frame = toFrame(game, 1)
    const before = { ...game.player }

    game.player.x += 1
    game.chests[0]!.opened = true

    expect(frame.player).toEqual(before)
    expect(frame.chests[0]!.opened).toBe(false)
  })

  it('sends the cards as a list instead of a Set, with the log', () => {
    const game = createGame(createRng(1), ['card-a', 'card-b'])
    const log = [{ id: 0, text: 'Coffre ouvert', tone: 'good' as const }]
    const frame = overTheWire(toFrame(game, 1, log))
    expect(frame.ownedCards).toEqual(['card-a', 'card-b'])
    expect(frame.messages).toEqual(log)
    expect(toEnd(game, 2)).toEqual({ type: 'end', seq: 2, completed: false })
  })
})
