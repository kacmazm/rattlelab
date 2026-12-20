import type { CSSProperties } from 'react'
import { LargeMazeGrid } from './LargeMazeGrid'
import type { MazeFixture, Position } from '../types'

interface MazeGridProps {
  fixture: MazeFixture
  showExpectedPath: boolean
  pathOverride?: Position[] | null
  pathEvidence?: 'fixture' | 'execution' | 'custom'
  traceStates?: Map<string, string>
  activeNeighbor?: { position: Position; decision: 'accepted' | 'rejected' } | null
  engine: 'rust' | 'rattle'
  selectedCell: Position | null
  onSelectCell: (position: Position) => void
}

function keyOf(position: Position): string {
  return `${position.row},${position.col}`
}

function samePosition(first: Position, second: Position): boolean {
  return first.row === second.row && first.col === second.col
}

function direction(from: Position, to: Position): string {
  if (to.row < from.row) return '↑'
  if (to.row > from.row) return '↓'
  if (to.col > from.col) return '→'
  return '←'
}

function cellDescription(fixture: MazeFixture, position: Position, pathCells: Set<string>, pathEvidence: 'fixture' | 'execution' | 'custom'): string {
  const { request } = fixture
  if (samePosition(position, request.start)) return 'start'
  if (samePosition(position, request.destination)) return 'goal'
  if (request.obstacles.some((obstacle) => keyOf(obstacle) === keyOf(position))) return 'obstacle'
  if (pathCells.has(keyOf(position))) return pathEvidence === 'execution' ? 'Rust execution path' : 'fixture expected path'
  return 'open cell'
}

export function MazeGrid({
  fixture,
  showExpectedPath,
  pathOverride,
  pathEvidence = 'fixture',
  traceStates,
  activeNeighbor,
  engine,
  selectedCell,
  onSelectCell,
}: MazeGridProps) {
  const { request, expected } = fixture
  const path = pathOverride ?? (showExpectedPath && expected?.status === 'found' ? expected.path ?? [] : [])
  if (request.width * request.height > 1024) {
    return <LargeMazeGrid fixture={fixture} path={path} traceStates={traceStates} activeNeighbor={activeNeighbor} engine={engine} selectedCell={selectedCell} onSelectCell={onSelectCell} />
  }
  const pathCells = new Set(path.map(keyOf))
  const pathIndex = new Map(path.map((position, index) => [keyOf(position), index]))
  const gap = 4
  const axis = 24
  const maxCell = Math.min(46, 430 / request.height)
  const boardWidth = axis + request.width * maxCell + Math.max(0, request.width - 1) * gap
  const boardStyle = {
    '--cell-gap': `${gap}px`,
    '--columns': request.width,
    '--rows': request.height,
    '--max-cell': `${maxCell}px`,
    width: `min(100%, ${boardWidth}px)`,
  } as CSSProperties
  const gridStyle = {
    gridTemplateColumns: `repeat(${request.width}, minmax(0, 1fr))`,
  } as CSSProperties
  const endpointLayerStyle = {
    ...gridStyle,
    gridTemplateRows: `repeat(${request.height}, minmax(0, 1fr))`,
  } as CSSProperties
  const routePoints = path
    .map((position) => `${position.col + 0.5},${position.row + 0.5}`)
    .join(' ')

  return (
    <div className="maze-wrap">
      <div className="maze-board" style={boardStyle}>
        <div className="maze-axis-corner" aria-hidden="true">col</div>
        <div className="maze-column-coordinates" style={gridStyle} aria-hidden="true">
          {Array.from({ length: request.width }, (_, col) => <span key={col}>{col}</span>)}
        </div>
        <div className="maze-row-coordinates" style={{ gridTemplateRows: `repeat(${request.height}, minmax(0, 1fr))` }} aria-hidden="true">
          {Array.from({ length: request.height }, (_, row) => <span key={row}>{row}</span>)}
        </div>
        <div className="maze-grid-area">
          <div
            className={`maze-grid maze-grid--${engine}`}
            style={gridStyle}
            role="group"
            aria-label={`${request.width} by ${request.height} ${engine} ${pathEvidence === 'execution' ? 'execution result' : pathEvidence === 'custom' ? 'custom map preview' : 'fixture preview'}`}
          >
            {path.length > 1 && (
              <svg className="maze-route" viewBox={`0 0 ${request.width} ${request.height}`} preserveAspectRatio="none" aria-hidden="true">
                <polyline points={routePoints} />
              </svg>
            )}
            {Array.from({ length: request.width * request.height }, (_, index) => {
            const position = { row: Math.floor(index / request.width), col: index % request.width }
            const description = cellDescription(fixture, position, pathCells, pathEvidence)
            const isStart = samePosition(position, request.start)
            const isGoal = samePosition(position, request.destination)
            const isObstacle = description === 'obstacle'
            const isPath = description === 'fixture expected path'
            const isSelected = selectedCell !== null && samePosition(selectedCell, position)
            const traceState = traceStates?.get(keyOf(position))
            const isActiveNeighbor = activeNeighbor !== null && activeNeighbor !== undefined && samePosition(activeNeighbor.position, position)
            const currentPathIndex = pathIndex.get(keyOf(position))
            const nextPosition = currentPathIndex === undefined ? undefined : path[currentPathIndex + 1]
            const showDirection = currentPathIndex !== undefined && currentPathIndex > 0 && currentPathIndex % 2 === 0 && nextPosition

            return (
              <button
                className={[
                  'maze-cell',
                  isStart ? 'maze-cell--start' : '',
                  isGoal ? 'maze-cell--destination' : '',
                  isObstacle ? 'maze-cell--obstacle' : '',
                  isPath ? 'maze-cell--path' : '',
                  traceState ? `maze-cell--trace-${traceState}` : '',
                  isActiveNeighbor ? `maze-cell--neighbor-${activeNeighbor.decision}` : '',
                  isSelected ? 'maze-cell--selected' : '',
                ].filter(Boolean).join(' ')}
                key={keyOf(position)}
                type="button"
                aria-label={`Row ${position.row}, column ${position.col}: ${description}`}
                aria-pressed={isSelected}
                onClick={() => onSelectCell(position)}
              >
                {!isStart && !isGoal && showDirection && <span className="maze-direction" aria-hidden="true">{direction(position, nextPosition)}</span>}
              </button>
            )
            })}
            <div className="maze-endpoint-layer" style={endpointLayerStyle} aria-hidden="true">
              <span className="maze-endpoint maze-endpoint--start" style={{ gridColumn: request.start.col + 1, gridRow: request.start.row + 1 }}>S</span>
              <span className="maze-endpoint maze-endpoint--goal" style={{ gridColumn: request.destination.col + 1, gridRow: request.destination.row + 1 }}>G</span>
            </div>
          </div>
        </div>
      </div>
      <div className="grid-legend" aria-label="Grid legend">
        <span><i className="legend-swatch legend-swatch--start">S</i>Start</span>
        <span><i className="legend-swatch legend-swatch--destination">G</i>Goal</span>
        <span><i className="legend-swatch legend-swatch--obstacle" />Obstacle</span>
        {path.length > 0 && <span><i className="legend-swatch legend-swatch--path" />{pathEvidence === 'execution' ? 'Rust route' : 'Expected route'}</span>}
      </div>
    </div>
  )
}
