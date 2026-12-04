// Maze contracts and the perfect-maze generator, used by the web game and the API.
import { z } from './zod.js'

export const mazeSideSchema = z.enum(['NORTH', 'SOUTH', 'EAST', 'WEST', 'NONE'])

export type MazeSide = z.infer<typeof mazeSideSchema>

export const MAZE_MAX_SIZE = 100

const mazeDimension = z.coerce
  .number({ error: 'Maze dimensions must be numbers' })
  .int({ error: 'Maze dimensions must be integers' })
  .min(1, { error: 'Maze dimensions must be at least 1' })
  .max(MAZE_MAX_SIZE, { error: `Maze dimensions must be at most ${MAZE_MAX_SIZE}` })

export const mazeQuerySchema = z.object({
  width: mazeDimension.default(15),
  height: mazeDimension.default(10),
  start: mazeSideSchema.default('WEST'),
  end: mazeSideSchema.default('EAST'),
})

export type MazeQuery = z.infer<typeof mazeQuerySchema>

export interface Vec2D {
  x: number
  y: number
}

export interface Maze {
  size: Vec2D
  start: MazeSide
  end: MazeSide
  /** Indexed as matrix[row][col], (2 * size.y + 1) x (2 * size.x + 1); true = wall. */
  matrix: boolean[][]
}

const DIRECTIONS: readonly Vec2D[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
]

export class MazeGenerator {
  size: Vec2D
  start: MazeSide
  end: MazeSide
  private readonly random: () => number

  constructor(
    size: Vec2D,
    start: MazeSide = 'NONE',
    end: MazeSide = 'NONE',
    random: () => number = Math.random,
  ) {
    if (!Number.isInteger(size.x) || !Number.isInteger(size.y) || size.x < 1 || size.y < 1) {
      throw new RangeError(`Invalid maze size: ${size.x}x${size.y}`)
    }
    this.size = size
    this.start = start
    this.end = end
    this.random = random
  }

  /** Builds a perfect maze (exactly one path between any two cells) with an iterative recursive backtracker. */
  public generate(): Maze {
    const { x: width, y: height } = this.size
    const matrix: boolean[][] = Array.from({ length: 2 * height + 1 }, () =>
      Array.from({ length: 2 * width + 1 }, () => true),
    )
    const open = (col: number, row: number): void => {
      const line = matrix[row]
      if (line) line[col] = false
    }

    const visited: boolean[] = Array.from({ length: width * height }, () => false)
    const startCell: Vec2D = { x: this.randomInt(width), y: this.randomInt(height) }
    const stack: Vec2D[] = [startCell]
    visited[startCell.y * width + startCell.x] = true
    open(2 * startCell.x + 1, 2 * startCell.y + 1)

    for (let current = stack.at(-1); current; current = stack.at(-1)) {
      const cell = current
      const neighbors = DIRECTIONS.filter((d) => {
        const nx = cell.x + d.x
        const ny = cell.y + d.y
        return nx >= 0 && ny >= 0 && nx < width && ny < height && !visited[ny * width + nx]
      })

      const dir = neighbors[this.randomInt(neighbors.length)]
      if (!dir) {
        stack.pop() // dead end: backtrack
        continue
      }

      const next: Vec2D = { x: cell.x + dir.x, y: cell.y + dir.y }
      open(2 * cell.x + 1 + dir.x, 2 * cell.y + 1 + dir.y) // wall between both cells
      open(2 * next.x + 1, 2 * next.y + 1)
      visited[next.y * width + next.x] = true
      stack.push(next)
    }

    this.openSide(this.start, open)
    this.openSide(this.end, open)

    return { size: { ...this.size }, start: this.start, end: this.end, matrix }
  }

  /** Opens one outer wall on the given side, facing a random cell. */
  private openSide(side: MazeSide, open: (col: number, row: number) => void): void {
    const { x: width, y: height } = this.size
    const col = 2 * this.randomInt(width) + 1
    const row = 2 * this.randomInt(height) + 1
    switch (side) {
      case 'NORTH':
        return open(col, 0)
      case 'SOUTH':
        return open(col, 2 * height)
      case 'WEST':
        return open(0, row)
      case 'EAST':
        return open(2 * width, row)
      case 'NONE':
        return
    }
  }

  private randomInt(max: number): number {
    return Math.floor(this.random() * max)
  }
}
