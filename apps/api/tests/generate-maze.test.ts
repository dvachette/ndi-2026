import { describe, expect, it } from 'vitest'
import { MazeGenerator } from '@ndi-2026/shared'

const countOpen = (matrix: boolean[][]): number =>
  matrix.reduce((sum, row) => sum + row.filter((wall) => !wall).length, 0)

/** Counts open tiles reachable from the first cell (1, 1). */
const countReachable = (matrix: boolean[][]): number => {
  const seen = new Set<string>(['1,1'])
  const queue: [number, number][] = [[1, 1]]
  for (let item = queue.pop(); item; item = queue.pop()) {
    const [c, r] = item
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const key = `${c + dc},${r + dr}`
      if (matrix[r + dr]?.[c + dc] === false && !seen.has(key)) {
        seen.add(key)
        queue.push([c + dc, r + dr])
      }
    }
  }
  return seen.size
}

describe('MazeGenerator', () => {
  it('builds a (2h+1) x (2w+1) matrix', () => {
    const { matrix } = new MazeGenerator({ x: 7, y: 4 }).generate()
    expect(matrix).toHaveLength(9)
    for (const row of matrix) expect(row).toHaveLength(15)
  })

  it('builds a perfect maze: every cell reachable, no loop', () => {
    for (let i = 0; i < 20; i++) {
      const { matrix } = new MazeGenerator({ x: 10, y: 6 }).generate()
      const cells = 10 * 6
      // A spanning tree over n cells has exactly n - 1 opened walls.
      expect(countOpen(matrix)).toBe(cells + cells - 1)
      expect(countReachable(matrix)).toBe(countOpen(matrix))
    }
  })

  it('keeps the outer border closed when start and end are NONE', () => {
    const { matrix } = new MazeGenerator({ x: 5, y: 5 }).generate()
    expect(matrix[0]?.every(Boolean)).toBe(true)
    expect(matrix[10]?.every(Boolean)).toBe(true)
    expect(matrix.every((row) => row[0] && row[10])).toBe(true)
  })

  it('opens the outer wall on the start and end sides', () => {
    const { matrix } = new MazeGenerator({ x: 5, y: 3 }, 'NORTH', 'EAST').generate()
    expect(matrix[0]?.filter((wall) => !wall)).toHaveLength(1)
    expect(matrix.filter((row) => row[10] === false)).toHaveLength(1)
    expect(matrix[6]?.every(Boolean)).toBe(true)
    expect(matrix.every((row) => row[0])).toBe(true)
  })

  it('is deterministic for a given random source', () => {
    const seeded = () => {
      let s = 42
      return () => (s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31
    }
    const a = new MazeGenerator({ x: 8, y: 8 }, 'WEST', 'EAST', seeded()).generate()
    const b = new MazeGenerator({ x: 8, y: 8 }, 'WEST', 'EAST', seeded()).generate()
    expect(a.matrix).toEqual(b.matrix)
  })

  it('rejects invalid sizes', () => {
    expect(() => new MazeGenerator({ x: 0, y: 3 })).toThrow(RangeError)
    expect(() => new MazeGenerator({ x: 2.5, y: 3 })).toThrow(RangeError)
  })
})
