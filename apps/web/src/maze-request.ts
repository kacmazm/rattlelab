import type { MazeFixture, PathfindingRequest, Position } from './types'

export const MAZE_GENERATOR_VERSION = 'rattlelab-grid-v1'
export const DEFAULT_MAZE_SIZE = 12

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

function positionKey(position: Position): string {
  return `${position.row},${position.col}`
}

function isInside(position: Position, width: number, height: number): boolean {
  return position.row >= 0 && position.row < height && position.col >= 0 && position.col < width
}

function samePosition(first: Position, second: Position): boolean {
  return first.row === second.row && first.col === second.col
}

export function validateMazeRequest(value: unknown): string[] {
  if (!isRecord(value)) return ['Request must be a JSON object.']
  const allowedKeys = new Set(['schema_version', 'width', 'height', 'start', 'destination', 'obstacles'])
  const extraKey = Object.keys(value).find((key) => !allowedKeys.has(key))
  if (extraKey) return [`Unexpected request field: ${extraKey}.`]
  if (value.schema_version !== 1) return ['schema_version must be 1.']
  if (!isInteger(value.width) || value.width < 1 || value.width > 256) return ['width must be an integer from 1 to 256.']
  if (!isInteger(value.height) || value.height < 1 || value.height > 256) return ['height must be an integer from 1 to 256.']

  const parsePosition = (position: unknown): Position | null => {
    if (!isRecord(position) || Object.keys(position).some((key) => key !== 'row' && key !== 'col')) {
      return null
    }
    if (!isInteger(position.row) || !isInteger(position.col) || position.row < 0 || position.col < 0) return null
    return { row: position.row, col: position.col }
  }

  const start = parsePosition(value.start)
  const destination = parsePosition(value.destination)
  if (!start) return ['start must contain non-negative integer row and col coordinates.']
  if (!destination) return ['destination must contain non-negative integer row and col coordinates.']
  if (!isInside(start, value.width, value.height)) return ['start must be inside the grid.']
  if (!isInside(destination, value.width, value.height)) return ['destination must be inside the grid.']
  if (!Array.isArray(value.obstacles)) return ['obstacles must be an array.']

  const obstacleKeys = new Set<string>()
  for (const [index, rawObstacle] of value.obstacles.entries()) {
    const obstacle = parsePosition(rawObstacle)
    if (!obstacle) return [`obstacles[${index}] must contain non-negative integer row and col coordinates.`]
    if (!isInside(obstacle, value.width, value.height)) return [`obstacles[${index}] must be inside the grid.`]
    const key = positionKey(obstacle)
    if (obstacleKeys.has(key)) return [`Duplicate obstacle at (${obstacle.row}, ${obstacle.col}).`]
    if (samePosition(obstacle, start) || samePosition(obstacle, destination)) return ['Start and destination cells cannot be obstacles.']
    obstacleKeys.add(key)
  }
  return []
}

export function createDefaultMaze(size = DEFAULT_MAZE_SIZE): PathfindingRequest {
  const boundedSize = Math.max(1, Math.min(256, Math.trunc(size)))
  return {
    schema_version: 1,
    width: boundedSize,
    height: boundedSize,
    start: { row: 0, col: 0 },
    destination: { row: boundedSize - 1, col: boundedSize - 1 },
    obstacles: [],
  }
}

export function resizeMaze(request: PathfindingRequest, width: number, height: number): PathfindingRequest {
  const nextWidth = Math.max(1, Math.min(256, Math.trunc(width)))
  const nextHeight = Math.max(1, Math.min(256, Math.trunc(height)))
  const nextStart = { row: Math.min(request.start.row, nextHeight - 1), col: Math.min(request.start.col, nextWidth - 1) }
  const nextDestination = { row: Math.min(request.destination.row, nextHeight - 1), col: Math.min(request.destination.col, nextWidth - 1) }
  const obstacles = request.obstacles.filter((position) => (
    isInside(position, nextWidth, nextHeight) && !samePosition(position, nextStart) && !samePosition(position, nextDestination)
  ))
  return { ...request, width: nextWidth, height: nextHeight, start: nextStart, destination: nextDestination, obstacles }
}

export function interpolateMazeCells(from: Position, to: Position): Position[] {
  const rows = to.row - from.row
  const cols = to.col - from.col
  const steps = Math.max(Math.abs(rows), Math.abs(cols))
  if (steps === 0) return []
  return Array.from({ length: steps }, (_, index) => {
    const step = index + 1
    return { row: Math.round(from.row + rows * step / steps), col: Math.round(from.col + cols * step / steps) }
  })
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function generateMaze(request: PathfindingRequest, seed: number, densityPercent: number): PathfindingRequest {
  const random = mulberry32(seed)
  const density = Math.max(0, Math.min(80, densityPercent)) / 100
  const obstacles: Position[] = []
  for (let row = 0; row < request.height; row += 1) {
    for (let col = 0; col < request.width; col += 1) {
      const position = { row, col }
      if (samePosition(position, request.start) || samePosition(position, request.destination)) continue
      if (random() < density) obstacles.push(position)
    }
  }
  return { ...request, obstacles }
}

export function parseMazeRequest(text: string): PathfindingRequest {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON. Check the syntax and try again.')
  }
  const errors = validateMazeRequest(value)
  if (errors.length > 0) throw new Error(errors[0] ?? 'Request is invalid.')
  return value as PathfindingRequest
}

export function duplicateFixture(fixture: MazeFixture): PathfindingRequest {
  return JSON.parse(JSON.stringify(fixture.request)) as PathfindingRequest
}
