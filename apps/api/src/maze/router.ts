import express from 'express'
import { MazeGenerator, mazeQuerySchema, type ApiError, type Maze } from '@ndi-2026/shared'

export function createMazeRouter(): express.Router {
  const router = express.Router()

  router.get('/', (req, res) => {
    const parsed = mazeQuerySchema.safeParse(req.query)
    if (!parsed.success) {
      const body: ApiError = { error: parsed.error.issues.map((issue) => issue.message).join(', ') }
      res.status(400).json(body)
      return
    }
    const { width, height, start, end } = parsed.data
    const maze: Maze = new MazeGenerator({ x: width, y: height }, start, end).generate()
    res.json(maze)
  })

  return router
}
