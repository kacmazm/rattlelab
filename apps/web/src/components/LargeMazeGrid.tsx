import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { MazeFixture, Position } from '../types'

interface LargeMazeGridProps {
  fixture: MazeFixture
  path: Position[]
  traceStates?: Map<string, string>
  activeNeighbor?: { position: Position; decision: 'accepted' | 'rejected' } | null
  engine: 'rust' | 'rattle'
  selectedCell: Position | null
  onSelectCell: (position: Position) => void
}

const CELL = 8
const MAX_BACKING_PIXELS = 16_000_000

function keyOf({ row, col }: Position) { return `${row},${col}` }
function same(first: Position, second: Position) { return first.row === second.row && first.col === second.col }

/** Canvas-backed fallback for large maps; avoids tens of thousands of interactive DOM nodes. */
export function LargeMazeGrid({ fixture, path, traceStates, activeNeighbor, engine, selectedCell, onSelectCell }: LargeMazeGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [focused, setFocused] = useState<Position>(selectedCell ?? fixture.request.start)
  const { request } = fixture
  const obstacleSet = useMemo(() => new Set(request.obstacles.map(keyOf)), [request.obstacles])
  const pathSet = useMemo(() => new Set(path.map(keyOf)), [path])
  const width = request.width * CELL
  const height = request.height * CELL

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_BACKING_PIXELS / (width * height)))
    canvas.width = Math.max(1, Math.floor(width * pixelRatio))
    canvas.height = Math.max(1, Math.floor(height * pixelRatio))
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    context.fillStyle = '#0c0f14'
    context.fillRect(0, 0, width, height)
    for (let row = 0; row < request.height; row += 1) {
      for (let col = 0; col < request.width; col += 1) {
        const point = { row, col }
        const key = keyOf(point)
        const isStart = same(point, request.start)
        const isGoal = same(point, request.destination)
        const trace = traceStates?.get(key)
        let color = obstacleSet.has(key) ? '#46505f' : pathSet.has(key) ? '#3d3027' : '#1a2029'
        if (trace === 'discovered') color = '#263d3b'
        if (trace === 'dequeued') color = '#34454a'
        if (trace === 'expanded') color = '#41404b'
        if (trace === 'rejected') color = '#49343a'
        if (isStart) color = '#193a34'
        if (isGoal) color = '#3c252d'
        context.fillStyle = color
        context.fillRect(col * CELL + 0.6, row * CELL + 0.6, CELL - 1.2, CELL - 1.2)
      }
    }
    if (path.length > 1) {
      context.beginPath()
      context.strokeStyle = '#e3a872'
      context.lineWidth = Math.max(1.5, CELL * 0.23)
      context.lineCap = 'round'
      context.lineJoin = 'round'
      path.forEach((point, index) => {
        const x = (point.col + 0.5) * CELL
        const y = (point.row + 0.5) * CELL
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      })
      context.stroke()
    }
    if (activeNeighbor) {
      context.strokeStyle = activeNeighbor.decision === 'accepted' ? '#78c7a8' : '#e2929b'
      context.lineWidth = 1.5
      context.strokeRect(activeNeighbor.position.col * CELL + 1, activeNeighbor.position.row * CELL + 1, CELL - 2, CELL - 2)
    }
    context.strokeStyle = '#91a8c3'
    context.lineWidth = 1.5
    context.strokeRect(focused.col * CELL + 1, focused.row * CELL + 1, CELL - 2, CELL - 2)
    for (const [position, label, color] of [[request.start, 'S', '#76d6b5'], [request.destination, 'G', '#e890a0']] as const) {
      context.fillStyle = '#0c0f14'
      context.beginPath()
      context.arc((position.col + 0.5) * CELL, (position.row + 0.5) * CELL, CELL * 0.38, 0, Math.PI * 2)
      context.fill()
      context.strokeStyle = color
      context.lineWidth = 1.2
      context.stroke()
      context.fillStyle = color
      context.font = '600 6px ui-monospace, monospace'
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.fillText(label, (position.col + 0.5) * CELL, (position.row + 0.5) * CELL)
    }
  }, [activeNeighbor, focused, height, obstacleSet, path, pathSet, request, traceStates, width])

  function pointAt(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    return {
      row: Math.max(0, Math.min(request.height - 1, Math.floor((event.clientY - rect.top) * request.height / rect.height))),
      col: Math.max(0, Math.min(request.width - 1, Math.floor((event.clientX - rect.left) * request.width / rect.width))),
    }
  }
  function select(position: Position) { setFocused(position); onSelectCell(position) }
  function handleKey(event: KeyboardEvent<HTMLCanvasElement>) {
    const delta = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as const)[event.key as 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight']
    if (!delta) return
    event.preventDefault()
    select({ row: Math.max(0, Math.min(request.height - 1, focused.row + delta[0])), col: Math.max(0, Math.min(request.width - 1, focused.col + delta[1])) })
  }

  const selected = selectedCell ?? focused
  const selectedLabel = obstacleSet.has(keyOf(selected)) ? 'obstacle' : pathSet.has(keyOf(selected)) ? 'path cell' : same(selected, request.start) ? 'start' : same(selected, request.destination) ? 'destination' : 'open cell'
  return <div className="large-maze-wrap">
    <div className="large-maze-scroll">
      <canvas ref={canvasRef} className="large-maze-canvas" role="grid" tabIndex={0}
        aria-label={`${request.width} columns by ${request.height} rows, ${engine} map. Use arrow keys to inspect cells.`}
        aria-describedby="large-maze-selection"
        aria-rowcount={request.height} aria-colcount={request.width}
        onPointerDown={(event) => { const point = pointAt(event); if (point) select(point) }} onKeyDown={handleKey} />
    </div>
    <div className="large-maze-meta"><span>{request.height} rows × {request.width} columns · scroll to inspect</span><span id="large-maze-selection" aria-live="polite">({selected.row}, {selected.col}) · {selectedLabel}</span></div>
    <div className="grid-legend" aria-label="Grid legend"><span><i className="legend-swatch legend-swatch--start">S</i>Start</span><span><i className="legend-swatch legend-swatch--destination">G</i>Goal</span><span><i className="legend-swatch legend-swatch--obstacle" />Obstacle</span>{path.length > 0 && <span><i className="legend-swatch legend-swatch--path" />Route</span>}</div>
  </div>
}
