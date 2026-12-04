import { onMounted, onUnmounted, type ShallowRef } from 'vue'
import { storeToRefs } from 'pinia'
import type { Direction } from '@/game/engine'
import { render } from '@/game/render'
import { useGameStore } from '@/stores/game'

const KEYS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  z: 'up',
  w: 'up',
  s: 'down',
  q: 'left',
  a: 'left',
  d: 'right',
}

/** Browser side of the game: animation loop, keyboard and canvas. The game itself is in the store. */
export function useMazeGame(canvas: Readonly<ShallowRef<HTMLCanvasElement | null>>) {
  const game = useGameStore()
  const { hud, messages, scoreStatus } = storeToRefs(game)
  let frame = 0
  let last = 0
  const held: Direction[] = []

  function tick(now: number): void {
    const dt = last ? Math.min(now - last, 100) : 0
    last = now
    game.step(dt, [...held].reverse(), now)
    const ctx = canvas.value?.getContext('2d')
    if (ctx && game.state) render(ctx, game.state, now)
    frame = requestAnimationFrame(tick)
  }

  const directionOf = (event: KeyboardEvent) =>
    KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key]

  function onKeyDown(event: KeyboardEvent): void {
    const target = event.target
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return
    const dir = directionOf(event)
    if (!dir || !game.state) return
    event.preventDefault()
    if (!held.includes(dir)) held.push(dir)
  }

  function onKeyUp(event: KeyboardEvent): void {
    const dir = directionOf(event)
    const index = dir ? held.indexOf(dir) : -1
    if (index >= 0) held.splice(index, 1)
  }

  function releaseKeys(): void {
    held.length = 0
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', releaseKeys)
    frame = requestAnimationFrame(tick)
  })

  onUnmounted(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', releaseKeys)
  })

  return {
    hud,
    messages,
    scoreStatus,
    start(name: string) {
      releaseKeys()
      game.start(name)
    },
    quit: game.quit,
    answer: game.answer,
    closeFight() {
      releaseKeys()
      game.closeFight()
    },
    gamble: game.gamble,
    closeChest() {
      releaseKeys()
      game.closeChest()
    },
  }
}
