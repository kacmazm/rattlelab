import boundaryStartExpected from '../../../../tests/fixtures/boundary-start.expected.json'
import boundaryStartRequest from '../../../../tests/fixtures/boundary-start.request.json'
import depthFirstExpected from '../../../../tests/fixtures/depth-first-counterexample.expected.json'
import depthFirstRequest from '../../../../tests/fixtures/depth-first-counterexample.request.json'
import equalEndpointsExpected from '../../../../tests/fixtures/equal-endpoints.expected.json'
import equalEndpointsRequest from '../../../../tests/fixtures/equal-endpoints.request.json'
import obstacleDetourExpected from '../../../../tests/fixtures/obstacle-detour.expected.json'
import obstacleDetourRequest from '../../../../tests/fixtures/obstacle-detour.request.json'
import straightLineExpected from '../../../../tests/fixtures/straight-line.expected.json'
import straightLineRequest from '../../../../tests/fixtures/straight-line.request.json'
import unreachableExpected from '../../../../tests/fixtures/unreachable.expected.json'
import unreachableRequest from '../../../../tests/fixtures/unreachable.request.json'
import type { FixtureResult, MazeFixture, PathfindingRequest, Position } from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPosition(value: unknown): value is Position {
  return (
    isRecord(value) &&
    typeof value.row === 'number' &&
    typeof value.col === 'number' &&
    Number.isInteger(value.row) &&
    Number.isInteger(value.col) &&
    Number(value.row) >= 0 &&
    Number(value.col) >= 0
  )
}

function parseRequest(value: unknown): PathfindingRequest {
  if (
    !isRecord(value) ||
    value.schema_version !== 1 ||
    typeof value.width !== 'number' ||
    typeof value.height !== 'number' ||
    !Number.isInteger(value.width) ||
    !Number.isInteger(value.height) ||
    !isPosition(value.start) ||
    !isPosition(value.destination) ||
    !Array.isArray(value.obstacles) ||
    !value.obstacles.every(isPosition)
  ) {
    throw new Error('A repository fixture does not match the pathfinding request contract.')
  }

  return value as unknown as PathfindingRequest
}

function parseExpected(value: unknown): FixtureResult {
  if (!isRecord(value) || value.schema_version !== 1) {
    throw new Error('A repository fixture does not match the pathfinding result contract.')
  }

  if (
    value.status === 'found' &&
    Array.isArray(value.path) &&
    value.path.every(isPosition) &&
    typeof value.moves === 'number' &&
    Number.isInteger(value.moves)
  ) {
    return value as unknown as FixtureResult
  }

  if (value.status === 'unreachable' && value.path === null && value.moves === null) {
    return value as unknown as FixtureResult
  }

  throw new Error('A repository fixture has an unsupported expected-result shape.')
}

export const fixtures: MazeFixture[] = [
  {
    id: 'obstacle-detour',
    name: 'Obstacle detour',
    description: 'Equal-length upper and lower routes exercise deterministic tie-breaking.',
    request: parseRequest(obstacleDetourRequest),
    expected: parseExpected(obstacleDetourExpected),
  },
  {
    id: 'boundary-start',
    name: 'Boundary start',
    description: 'Begins at the upper-left edge without requiring an outer wall.',
    request: parseRequest(boundaryStartRequest),
    expected: parseExpected(boundaryStartExpected),
  },
  {
    id: 'straight-line',
    name: 'Straight line',
    description: 'An unobstructed route across a single row.',
    request: parseRequest(straightLineRequest),
    expected: parseExpected(straightLineExpected),
  },
  {
    id: 'unreachable',
    name: 'Unreachable destination',
    description: 'A full-height obstacle barrier separates start and destination.',
    request: parseRequest(unreachableRequest),
    expected: parseExpected(unreachableExpected),
  },
  {
    id: 'equal-endpoints',
    name: 'Equal endpoints',
    description: 'Start equals destination; the expected path has zero moves.',
    request: parseRequest(equalEndpointsRequest),
    expected: parseExpected(equalEndpointsExpected),
  },
  {
    id: 'depth-first-counterexample',
    name: 'Depth-first counterexample',
    description: 'A long open grid used to expose a stack substituted for the BFS queue.',
    request: parseRequest(depthFirstRequest),
    expected: parseExpected(depthFirstExpected),
  },
]
