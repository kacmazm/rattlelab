import { describe, expect, it } from 'vitest'
import { createDefaultMaze, duplicateFixture, generateMaze, interpolateMazeCells, parseMazeRequest, resizeMaze, validateMazeRequest } from './maze-request'
import { fixtures } from './data/fixtures'

describe('custom maze request utilities', () => {
  it('creates an empty 12 by 12 request and accepts equal endpoints', () => {
    const request = createDefaultMaze()
    expect(request).toMatchObject({ schema_version: 1, width: 12, height: 12, start: { row: 0, col: 0 }, destination: { row: 11, col: 11 }, obstacles: [] })
    expect(validateMazeRequest({ ...request, destination: request.start })).toEqual([])
  })

  it('clamps dimensions and removes out-of-range or endpoint obstacles when resized', () => {
    const request = { ...createDefaultMaze(4), start: { row: 3, col: 3 }, destination: { row: 2, col: 2 }, obstacles: [{ row: 1, col: 1 }, { row: 3, col: 3 }, { row: 3, col: 1 }] }
    expect(resizeMaze(request, 2, 2)).toEqual({ ...request, width: 2, height: 2, start: { row: 1, col: 1 }, destination: { row: 1, col: 1 }, obstacles: [] })
    expect(createDefaultMaze(400).width).toBe(256)
  })

  it('generates repeatable grids from the same dimensions, seed and density', () => {
    const request = createDefaultMaze(32)
    const first = generateMaze(request, 9182, 28)
    expect(generateMaze(request, 9182, 28)).toEqual(first)
    expect(first.obstacles).not.toContainEqual(first.start)
    expect(first.obstacles).not.toContainEqual(first.destination)
    expect(generateMaze(request, 9183, 28)).not.toEqual(first)
  })

  it('fills every intermediate cell between sparse pointer samples', () => {
    expect(interpolateMazeCells({ row: 0, col: 2 }, { row: 5, col: 2 })).toEqual([
      { row: 1, col: 2 }, { row: 2, col: 2 }, { row: 3, col: 2 }, { row: 4, col: 2 }, { row: 5, col: 2 },
    ])
    expect(interpolateMazeCells({ row: 2, col: 2 }, { row: 2, col: 2 })).toEqual([])
  })

  it('round-trips only valid request v1 data and rejects invalid imports', () => {
    const request = generateMaze(createDefaultMaze(), 12, 10)
    expect(parseMazeRequest(`${JSON.stringify(request)}\n`)).toEqual(request)
    expect(() => parseMazeRequest('{')).toThrow(/valid JSON/)
    expect(() => parseMazeRequest(JSON.stringify({ ...request, note: 'extra' }))).toThrow(/Unexpected request field/)
    expect(() => parseMazeRequest(JSON.stringify({ ...request, obstacles: [request.start] }))).toThrow(/cannot be obstacles/)
    expect(() => parseMazeRequest(JSON.stringify({ ...request, obstacles: [request.obstacles[0], request.obstacles[0]] }))).toThrow(/Duplicate obstacle/)
    expect(() => parseMazeRequest(JSON.stringify({ ...request, destination: { row: 12, col: 0 } }))).toThrow(/inside the grid/)
  })

  it('duplicates fixture request data without changing the source fixture', () => {
    const fixture = fixtures[0]
    expect(fixture).toBeDefined()
    if (!fixture) return
    const copy = duplicateFixture(fixture)
    expect(copy).toEqual(fixture.request)
    expect(copy).not.toBe(fixture.request)
    expect(copy.obstacles).not.toBe(fixture.request.obstacles)
  })
})
