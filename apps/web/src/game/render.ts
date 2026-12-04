import { hasEffect, visualPos, type GameState, type Pos } from './engine'

export const TILE = 24

const COLORS = {
  void: '#0d0e14',
  wall: '#2c2f45',
  wallEdge: '#3d4160',
  floor: '#ece3cf',
  fog: 'rgba(13, 14, 20, 0.6)',
  exit: '#d9a521',
  chest: '#8a5a2b',
  chestBand: '#e2b33c',
  chestOpen: '#5b4130',
  portal: '#8e5bd9',
  monster: '#c8353c',
  player: '#1f8a8a',
  playerEdge: '#0f4d4d',
}

/** Draws the visible part of the maze, centered on the player. `now` drives the animations. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, now: number): void {
  const { width, height } = ctx.canvas
  const rows = state.maze.matrix.length
  const cols = state.maze.matrix[0]?.length ?? 0
  // Entities are drawn between tiles while they glide; the camera follows the drawn player
  const player = visualPos(state.player, state.playerGlide, state.time)
  // Whole pixels: a fractional offset would blur the tile edges while scrolling
  const camX = Math.round(camera(player.x, cols, width))
  const camY = Math.round(camera(player.y, rows, height))

  ctx.fillStyle = COLORS.void
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(-camX, -camY)

  const x0 = Math.max(0, Math.floor(camX / TILE))
  const y0 = Math.max(0, Math.floor(camY / TILE))
  const x1 = Math.min(cols, Math.ceil((camX + width) / TILE))
  const y1 = Math.min(rows, Math.ceil((camY + height) / TILE))
  const seen = (p: Pos) => state.seen[p.y]?.[p.x] ?? false
  const visible = (p: Pos) => state.visible[p.y]?.[p.x] ?? false

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!seen({ x, y })) continue
      const wall = state.maze.matrix[y]?.[x] ?? true
      ctx.fillStyle = wall ? COLORS.wall : COLORS.floor
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE)
      if (wall && !(state.maze.matrix[y + 1]?.[x] ?? true)) {
        ctx.fillStyle = COLORS.wallEdge
        ctx.fillRect(x * TILE, (y + 1) * TILE - 4, TILE, 4)
      }
    }
  }

  if (seen(state.exit)) drawExit(ctx, state.exit, now)
  for (const chest of state.chests) if (seen(chest.pos)) drawChest(ctx, chest.pos, chest.opened)
  for (const portal of state.portals) {
    if (!portal.used && seen(portal.pos)) drawPortal(ctx, portal.pos, now)
  }

  // Remembered but out of sight: dimmed
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (seen({ x, y }) && !visible({ x, y })) {
        ctx.fillStyle = COLORS.fog
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE)
      }
    }
  }

  const frozen = hasEffect(state, 'freeze')
  for (const monster of state.monsters) {
    if (visible(monster.pos)) {
      drawMonster(ctx, visualPos(monster.pos, monster.glide, state.time), now, frozen)
    }
  }
  drawPlayer(ctx, player)
  ctx.restore()
}

/** Camera offset on one axis: follows the player, clamped to the map, centered if the map is small. */
function camera(tile: number, tiles: number, viewport: number): number {
  const size = tiles * TILE
  if (size <= viewport) return (size - viewport) / 2
  return Math.min(size - viewport, Math.max(0, tile * TILE + TILE / 2 - viewport / 2))
}

const center = (p: Pos) => ({ cx: p.x * TILE + TILE / 2, cy: p.y * TILE + TILE / 2 })

function drawExit(ctx: CanvasRenderingContext2D, p: Pos, now: number): void {
  const { cx, cy } = center(p)
  const glow = 0.5 + 0.5 * Math.sin(now / 300)
  ctx.fillStyle = `rgba(217, 165, 33, ${0.25 + 0.25 * glow})`
  ctx.fillRect(p.x * TILE, p.y * TILE, TILE, TILE)
  ctx.fillStyle = COLORS.exit
  ctx.beginPath()
  ctx.moveTo(cx - 7, cy + 9)
  ctx.lineTo(cx - 7, cy - 2)
  ctx.arc(cx, cy - 2, 7, Math.PI, 0)
  ctx.lineTo(cx + 7, cy + 9)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = COLORS.wall
  ctx.fillRect(cx - 3, cy, 6, 9)
}

function drawChest(ctx: CanvasRenderingContext2D, p: Pos, opened: boolean): void {
  const x = p.x * TILE + 4
  const y = p.y * TILE + 7
  ctx.fillStyle = opened ? COLORS.chestOpen : COLORS.chest
  ctx.fillRect(x, y, TILE - 8, TILE - 11)
  if (opened) {
    ctx.fillRect(x, y - 5, TILE - 8, 3)
    return
  }
  ctx.fillStyle = COLORS.chestBand
  ctx.fillRect(x, y + 4, TILE - 8, 2)
  ctx.fillRect(x + (TILE - 8) / 2 - 2, y + 2, 4, 6)
}

function drawPortal(ctx: CanvasRenderingContext2D, p: Pos, now: number): void {
  const { cx, cy } = center(p)
  const angle = now / 400
  ctx.lineWidth = 3
  ctx.strokeStyle = COLORS.portal
  ctx.beginPath()
  ctx.arc(cx, cy, 8, angle, angle + Math.PI * 1.5)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, 4, -angle * 1.5, -angle * 1.5 + Math.PI)
  ctx.stroke()
}

function drawMonster(ctx: CanvasRenderingContext2D, p: Pos, now: number, frozen: boolean): void {
  const { cx, cy } = center(p)
  const bob = frozen ? 0 : Math.sin(now / 150 + p.x) * 1.5
  ctx.fillStyle = frozen ? '#7fb4d9' : COLORS.monster
  ctx.beginPath()
  ctx.arc(cx, cy - 1 + bob, 8, Math.PI, 0)
  ctx.lineTo(cx + 8, cy + 8 + bob)
  for (let i = 0; i < 4; i++) ctx.lineTo(cx + 6 - i * 4, cy + (i % 2 ? 8 : 5) + bob)
  ctx.lineTo(cx - 8, cy + 8 + bob)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillRect(cx - 5, cy - 3 + bob, 3, 4)
  ctx.fillRect(cx + 2, cy - 3 + bob, 3, 4)
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: Pos): void {
  const { cx, cy } = center(p)
  ctx.fillStyle = COLORS.player
  ctx.strokeStyle = COLORS.playerEdge
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(cx - 3, cy - 2, 2, 0, Math.PI * 2)
  ctx.arc(cx + 3, cy - 2, 2, 0, Math.PI * 2)
  ctx.fill()
}
