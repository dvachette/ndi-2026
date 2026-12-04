import bodyUrl from '@/assets/chest/bas.png'
import lidUrl from '@/assets/chest/haut.png'
import { hasEffect, visionRadius, visualPos, type GameState, type Pos } from './engine'

export const TILE = 32

/** A gallery of the museum: stone checkerboard floor, verdigris walls with a brass moulding. */
const COLORS = {
  void: '#0f1a18',
  /** Inside the map but not explored yet: the room can be guessed, not its walls. */
  unexplored: '#15241f',
  floorA: '#d6cbb3',
  floorB: '#c9bda3',
  wall: '#2f5b53',
  wallTop: '#4f857a',
  wallSide: '#1f3f39',
  wallFace: '#173029',
  moulding: 'rgba(226, 196, 122, 0.75)',
  fog: 'rgba(10, 18, 16, 0.55)',
  outline: '#1b1b1b',
  brass: '#c9a24a',
  brassLight: '#e2c47a',
  portalDeep: '#25183f',
  portalLight: '#b9a2ef',
  monster: '#b5373d',
  frozen: '#9cc7e0',
  player: '#2f8a7b',
}

/** Chest drawn from the same artwork as the opening animation: the lid's lock overlaps the body. */
const CHEST_ART = { width: 834, lidHeight: 328, bodyHeight: 370, lock: 0.1727 }

function loadImage(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null
  const img = new Image()
  img.src = url
  return img
}
const lidImage = loadImage(lidUrl)
const bodyImage = loadImage(bodyUrl)
const chestSprites = new Map<'closed' | 'open', HTMLCanvasElement>()

/** The chest scaled down once, smoothly; null until the images are loaded. */
function chestSprite(kind: 'closed' | 'open'): HTMLCanvasElement | null {
  const cached = chestSprites.get(kind)
  if (cached) return cached
  if (!lidImage?.complete || !bodyImage?.complete || !lidImage.naturalWidth) return null

  const scale = (TILE * 3) / CHEST_ART.width
  const overlap = CHEST_ART.width * CHEST_ART.lock
  const lidH = CHEST_ART.lidHeight * scale
  const bodyH = CHEST_ART.bodyHeight * scale
  const bodyY = kind === 'closed' ? lidH - overlap * scale : 0
  const sprite = document.createElement('canvas')
  sprite.width = Math.ceil(CHEST_ART.width * scale)
  sprite.height = Math.ceil(bodyY + bodyH)
  const ctx = sprite.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bodyImage, 0, bodyY, sprite.width, bodyH)
  if (kind === 'closed') ctx.drawImage(lidImage, 0, 0, sprite.width, lidH)
  chestSprites.set(kind, sprite)
  return sprite
}

/** Draws the visible part of the maze, centered on the player. `now` drives the animations. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, now: number): void {
  const { width, height } = ctx.canvas
  const matrix = state.maze.matrix
  const rows = matrix.length
  const cols = matrix[0]?.length ?? 0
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
  const isWall = (x: number, y: number) => matrix[y]?.[x] ?? true

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!seen({ x, y })) {
        ctx.fillStyle = COLORS.unexplored
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE)
        continue
      }
      if (isWall(x, y)) {
        drawWall(ctx, x, y, {
          above: !isWall(x, y - 1),
          below: !isWall(x, y + 1),
          left: !isWall(x - 1, y),
          right: !isWall(x + 1, y),
        })
      } else drawFloor(ctx, x, y, isWall(x, y - 1))
    }
  }

  if (seen(state.exit)) drawExit(ctx, state.exit, now)
  for (const chest of state.chests) if (seen(chest.pos)) drawChest(ctx, chest.pos, chest.opened)
  for (const portal of state.portals) {
    if (!portal.used && seen(portal.pos)) drawPortal(ctx, portal.pos, now)
  }

  // Remembered but out of sight: dimmed
  ctx.fillStyle = COLORS.fog
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (seen({ x, y }) && !visible({ x, y })) ctx.fillRect(x * TILE, y * TILE, TILE, TILE)
    }
  }

  const frozen = hasEffect(state, 'freeze')
  for (const monster of state.monsters) {
    if (visible(monster.pos)) {
      drawMonster(ctx, visualPos(monster.pos, monster.glide, state.time), player, now, frozen)
    }
  }
  drawPlayer(ctx, player)
  ctx.restore()

  drawSpotlight(ctx, player, camX, camY, visionRadius(state))
}

/** Camera offset on one axis: follows the player, clamped to the map, centered if the map is small. */
function camera(tile: number, tiles: number, viewport: number): number {
  const size = tiles * TILE
  if (size <= viewport) return (size - viewport) / 2
  return Math.min(size - viewport, Math.max(0, tile * TILE + TILE / 2 - viewport / 2))
}

const center = (p: Pos) => ({ cx: p.x * TILE + TILE / 2, cy: p.y * TILE + TILE / 2 })

function drawFloor(ctx: CanvasRenderingContext2D, x: number, y: number, wallAbove: boolean): void {
  const px = x * TILE
  const py = y * TILE
  ctx.fillStyle = (x + y) % 2 ? COLORS.floorA : COLORS.floorB
  ctx.fillRect(px, py, TILE, TILE)
  // Shadow cast by the wall above
  if (wallAbove) {
    const shade = ctx.createLinearGradient(0, py, 0, py + TILE * 0.3)
    shade.addColorStop(0, 'rgba(0, 0, 0, 0.28)')
    shade.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = shade
    ctx.fillRect(px, py, TILE, TILE * 0.3)
  }
}

/** Which sides of a wall tile face open floor. */
interface OpenSides {
  above: boolean
  below: boolean
  left: boolean
  right: boolean
}

/**
 * Walls in relief, lit from above: a bright top edge, darker sides, and a front face with a brass
 * moulding where the wall faces the floor below.
 */
function drawWall(ctx: CanvasRenderingContext2D, x: number, y: number, open: OpenSides): void {
  const px = x * TILE
  const py = y * TILE
  ctx.fillStyle = COLORS.wall
  ctx.fillRect(px, py, TILE, TILE)
  ctx.fillStyle = COLORS.wallSide
  if (open.left) ctx.fillRect(px, py, 3, TILE)
  if (open.right) ctx.fillRect(px + TILE - 3, py, 3, TILE)
  if (open.above) {
    ctx.fillStyle = COLORS.wallTop
    ctx.fillRect(px, py, TILE, 3)
  }
  if (open.below) {
    const face = Math.round(TILE * 0.32)
    ctx.fillStyle = COLORS.wallFace
    ctx.fillRect(px, py + TILE - face, TILE, face)
    ctx.fillStyle = COLORS.moulding
    ctx.fillRect(px, py + TILE - face, TILE, 2)
  }
}

function drawShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number): void {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)'
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, rx * 0.35, 0, 0, Math.PI * 2)
  ctx.fill()
}

/** The exit: an arched doorway in a brass frame, glowing softly. */
function drawExit(ctx: CanvasRenderingContext2D, p: Pos, now: number): void {
  const { cx, cy } = center(p)
  const w = TILE * 0.32
  const top = cy - TILE * 0.12
  const bottom = cy + TILE * 0.42
  const glow = 0.5 + 0.5 * Math.sin(now / 350)

  ctx.fillStyle = `rgba(226, 196, 122, ${0.15 + 0.2 * glow})`
  ctx.beginPath()
  ctx.arc(cx, cy, TILE * 0.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(cx - w, bottom)
  ctx.lineTo(cx - w, top)
  ctx.arc(cx, top, w, Math.PI, 0)
  ctx.lineTo(cx + w, bottom)
  ctx.closePath()
  ctx.fillStyle = COLORS.void
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = COLORS.outline
  ctx.stroke()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = COLORS.brassLight
  ctx.stroke()
}

function drawChest(ctx: CanvasRenderingContext2D, p: Pos, opened: boolean): void {
  const { cx, cy } = center(p)
  const sprite = chestSprite(opened ? 'open' : 'closed')
  const w = TILE * 0.82
  drawShadow(ctx, cx, cy + TILE * 0.36, w * 0.45)
  if (!sprite) {
    // Images not loaded yet
    ctx.fillStyle = opened ? '#5b4130' : '#964200'
    ctx.fillRect(cx - w / 2, cy - TILE * 0.2, w, TILE * 0.5)
    return
  }
  const h = (sprite.height / sprite.width) * w
  ctx.save()
  // An emptied chest stays in place, lidless and faded
  if (opened) ctx.globalAlpha = 0.5
  ctx.drawImage(sprite, cx - w / 2, cy + TILE * 0.38 - h, w, h)
  ctx.restore()
}

/** A portal: a gilded frame around a swirling painting; every portal looks the same. */
function drawPortal(ctx: CanvasRenderingContext2D, p: Pos, now: number): void {
  const { cx, cy } = center(p)
  const rx = TILE * 0.3
  const ry = TILE * 0.4
  const angle = now / 450

  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  const depth = ctx.createRadialGradient(cx, cy, 1, cx, cy, ry)
  depth.addColorStop(0, '#6b4fb8')
  depth.addColorStop(1, COLORS.portalDeep)
  ctx.fillStyle = depth
  ctx.fill()

  ctx.save()
  ctx.clip()
  ctx.strokeStyle = COLORS.portalLight
  ctx.lineWidth = 2
  for (let i = 0; i < 2; i++) {
    ctx.beginPath()
    ctx.arc(cx, cy, ry * (0.35 + i * 0.35), angle * (i ? -1.4 : 1), angle * (i ? -1.4 : 1) + 4)
    ctx.stroke()
  }
  ctx.restore()

  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.lineWidth = 5
  ctx.strokeStyle = COLORS.outline
  ctx.stroke()
  ctx.lineWidth = 3
  ctx.strokeStyle = COLORS.brass
  ctx.stroke()
}

function drawMonster(
  ctx: CanvasRenderingContext2D,
  p: Pos,
  target: Pos,
  now: number,
  frozen: boolean,
): void {
  const { cx, cy } = center(p)
  const r = TILE * 0.33
  const bob = frozen ? 0 : Math.sin(now / 150 + p.x) * 1.5
  drawShadow(ctx, cx, cy + TILE * 0.4, r * 0.8)

  ctx.beginPath()
  ctx.arc(cx, cy - 2 + bob, r, Math.PI, 0)
  ctx.lineTo(cx + r, cy + r + bob)
  for (let i = 1; i <= 4; i++) ctx.lineTo(cx + r - (i * r) / 2, cy + (i % 2 ? r * 0.65 : r) + bob)
  ctx.closePath()
  ctx.fillStyle = frozen ? COLORS.frozen : COLORS.monster
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = COLORS.outline
  ctx.stroke()

  // Eyes following the player
  const dx = Math.sign(target.x - p.x) * 1.5
  const dy = Math.sign(target.y - p.y) * 1.5
  for (const side of [-1, 1]) {
    const ex = cx + side * r * 0.4
    const ey = cy - r * 0.2 + bob
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(ex, ey, r * 0.25, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = COLORS.outline
    ctx.beginPath()
    ctx.arc(ex + dx, ey + dy, r * 0.12, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: Pos): void {
  const { cx, cy } = center(p)
  const r = TILE * 0.32
  drawShadow(ctx, cx, cy + TILE * 0.38, r * 0.85)
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = COLORS.player
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = COLORS.outline
  ctx.stroke()
  // A brass visitor badge
  ctx.beginPath()
  ctx.arc(cx, cy + r * 0.45, r * 0.22, 0, Math.PI * 2)
  ctx.fillStyle = COLORS.brassLight
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(cx - r * 0.35, cy - r * 0.2, r * 0.18, 0, Math.PI * 2)
  ctx.arc(cx + r * 0.35, cy - r * 0.2, r * 0.18, 0, Math.PI * 2)
  ctx.fill()
}

/** Gallery lighting: the visitor carries the light, the rest of the room falls into shadow. */
function drawSpotlight(
  ctx: CanvasRenderingContext2D,
  player: Pos,
  camX: number,
  camY: number,
  vision: number,
): void {
  if (!Number.isFinite(vision)) return
  const { cx, cy } = center(player)
  const x = cx - camX
  const y = cy - camY
  const light = ctx.createRadialGradient(x, y, TILE * 2, x, y, TILE * (vision + 3))
  light.addColorStop(0, 'rgba(8, 14, 13, 0)')
  light.addColorStop(1, 'rgba(8, 14, 13, 0.35)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
}
