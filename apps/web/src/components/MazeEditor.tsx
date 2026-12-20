import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, Eraser, Paintbrush, Redo2, RotateCcw, Shuffle, Undo2 } from 'lucide-react'
import { fixtures } from '../data/fixtures'
import { createDefaultMaze, duplicateFixture, generateMaze, interpolateMazeCells, MAZE_GENERATOR_VERSION, parseMazeRequest, resizeMaze } from '../maze-request'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import type { PathfindingRequest, Position } from '../types'

type EditorTool = 'obstacle' | 'erase' | 'start' | 'destination'
const MAX_HISTORY = 20
const MAX_BACKING_PIXELS = 16_000_000

interface MazeEditorProps {
  request: PathfindingRequest
  onRequestChange: (request: PathfindingRequest) => void
  onDuplicateFixture: (request: PathfindingRequest) => void
}

function keyOf(position: Position): string {
  return `${position.row},${position.col}`
}

function sameRequest(first: PathfindingRequest, second: PathfindingRequest): boolean {
  return JSON.stringify(first) === JSON.stringify(second)
}

export function MazeEditor({ request, onRequestChange, onDuplicateFixture }: MazeEditorProps) {
  const [tool, setTool] = useState<EditorTool>('obstacle')
  const [cellSize, setCellSize] = useState(28)
  const [selectedCell, setSelectedCell] = useState<Position>(request.start)
  const [seed, setSeed] = useState(42)
  const [density, setDensity] = useState(25)
  const [generatorInfo, setGeneratorInfo] = useState<string | null>(null)
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const requestRef = useRef(request)
  const toolRef = useRef(tool)
  const pointerDown = useRef(false)
  const gestureStart = useRef<PathfindingRequest | null>(null)
  const lastPaintedCell = useRef<Position | null>(null)
  const undoStack = useRef<PathfindingRequest[]>([])
  const redoStack = useRef<PathfindingRequest[]>([])

  useEffect(() => { requestRef.current = request }, [request])
  useEffect(() => { toolRef.current = tool }, [tool])

  const obstacleSet = useMemo(() => new Set(request.obstacles.map(keyOf)), [request.obstacles])
  const presetValue = request.width === request.height && [8, 12, 16, 24, 32].includes(request.width) ? String(request.width) : 'custom'

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const width = request.width * cellSize
    const height = request.height * cellSize
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_BACKING_PIXELS / (width * height)))
    canvas.width = Math.max(1, Math.round(width * ratio))
    canvas.height = Math.max(1, Math.round(height * ratio))
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    const context = canvas.getContext('2d')
    if (!context) return
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.fillStyle = '#0b0e13'
    context.fillRect(0, 0, width, height)
    for (let row = 0; row < request.height; row += 1) {
      for (let col = 0; col < request.width; col += 1) {
        const x = col * cellSize
        const y = row * cellSize
        const point = { row, col }
        const start = point.row === request.start.row && point.col === request.start.col
        const goal = point.row === request.destination.row && point.col === request.destination.col
        const blocked = obstacleSet.has(keyOf(point))
        context.fillStyle = start ? '#193a34' : goal ? '#3c252d' : blocked ? '#46505f' : '#1a2029'
        context.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2)
        context.strokeStyle = '#303846'
        context.lineWidth = 1
        context.strokeRect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1)
        if (start || goal) {
          const label = start && goal ? 'S/G' : start ? 'S' : 'G'
          context.fillStyle = start && goal ? '#d7c5a8' : start ? '#76d6b5' : '#e890a0'
          context.font = `600 ${Math.max(8, Math.min(14, cellSize * 0.48))}px ui-monospace, SFMono-Regular, Menlo, monospace`
          context.textAlign = 'center'
          context.textBaseline = 'middle'
          context.fillText(label, x + cellSize / 2, y + cellSize / 2, cellSize - 2)
        }
      }
    }
    const focusX = selectedCell.col * cellSize
    const focusY = selectedCell.row * cellSize
    context.strokeStyle = '#93a9c3'
    context.lineWidth = 2
    context.strokeRect(focusX + 2, focusY + 2, cellSize - 4, cellSize - 4)
  }, [request, cellSize, obstacleSet, selectedCell])

  function remember(previous: PathfindingRequest) {
    undoStack.current.push(previous)
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift()
    redoStack.current = []
    setCanUndo(undoStack.current.length > 0)
    setCanRedo(false)
  }

  function publish(next: PathfindingRequest) {
    requestRef.current = next
    onRequestChange(next)
  }

  function commit(next: PathfindingRequest) {
    const previous = requestRef.current
    if (sameRequest(previous, next)) return
    remember(previous)
    publish(next)
  }

  function applyTool(position: Position) {
    const current = requestRef.current
    const activeTool = toolRef.current
    let next = current
    const obstacles = current.obstacles
    const index = obstacles.findIndex((obstacle) => obstacle.row === position.row && obstacle.col === position.col)
    if (activeTool === 'obstacle') {
      const endpoint = (current.start.row === position.row && current.start.col === position.col) || (current.destination.row === position.row && current.destination.col === position.col)
      if (!endpoint && index < 0) next = { ...current, obstacles: [...obstacles, position] }
    } else if (activeTool === 'erase') {
      if (index >= 0) next = { ...current, obstacles: obstacles.filter((_, obstacleIndex) => obstacleIndex !== index) }
    } else {
      const nextObstacles = obstacles.filter((obstacle) => obstacle.row !== position.row || obstacle.col !== position.col)
      const endpoint = activeTool === 'start' ? { start: position } : { destination: position }
      next = { ...current, ...endpoint, obstacles: nextObstacles }
    }
    if (!sameRequest(current, next)) publish(next)
    setSelectedCell((current) => current.row === position.row && current.col === position.col ? current : position)
  }

  function cellAtEvent(event: PointerEvent<HTMLCanvasElement>): Position | null {
    const bounds = event.currentTarget.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return null
    const col = Math.floor(((event.clientX - bounds.left) / bounds.width) * requestRef.current.width)
    const row = Math.floor(((event.clientY - bounds.top) / bounds.height) * requestRef.current.height)
    if (row < 0 || col < 0 || row >= requestRef.current.height || col >= requestRef.current.width) return null
    return { row, col }
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return
    const position = cellAtEvent(event)
    if (!position) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    pointerDown.current = true
    gestureStart.current = requestRef.current
    lastPaintedCell.current = position
    applyTool(position)
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const position = cellAtEvent(event)
    if (!position) return
    setSelectedCell((current) => current.row === position.row && current.col === position.col ? current : position)
    if (!pointerDown.current) return
    const previous = lastPaintedCell.current
    if (!previous) {
      lastPaintedCell.current = position
      applyTool(position)
      return
    }
    for (const cell of interpolateMazeCells(previous, position)) applyTool(cell)
    if (previous.row === position.row && previous.col === position.col) return
    lastPaintedCell.current = position
  }

  function finishGesture() {
    if (!pointerDown.current) return
    pointerDown.current = false
    const initial = gestureStart.current
    const final = requestRef.current
    if (initial && !sameRequest(initial, final)) remember(initial)
    gestureStart.current = null
    lastPaintedCell.current = null
  }

  function handleKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    let next: Position | null = null
    if (event.key === 'ArrowUp') next = { ...selectedCell, row: Math.max(0, selectedCell.row - 1) }
    if (event.key === 'ArrowDown') next = { ...selectedCell, row: Math.min(request.height - 1, selectedCell.row + 1) }
    if (event.key === 'ArrowLeft') next = { ...selectedCell, col: Math.max(0, selectedCell.col - 1) }
    if (event.key === 'ArrowRight') next = { ...selectedCell, col: Math.min(request.width - 1, selectedCell.col + 1) }
    if (next) {
      event.preventDefault()
      setSelectedCell(next)
      const viewport = viewportRef.current
      if (viewport) {
        const left = next.col * cellSize
        const top = next.row * cellSize
        if (left < viewport.scrollLeft) viewport.scrollLeft = left
        if (left + cellSize > viewport.scrollLeft + viewport.clientWidth) viewport.scrollLeft = left + cellSize - viewport.clientWidth
        if (top < viewport.scrollTop) viewport.scrollTop = top
        if (top + cellSize > viewport.scrollTop + viewport.clientHeight) viewport.scrollTop = top + cellSize - viewport.clientHeight
      }
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      commit(applyToolToRequest(requestRef.current, selectedCell, toolRef.current))
    }
  }

  function resize(width: number, height: number) {
    const safeWidth = Math.max(1, Math.min(256, Math.trunc(Number.isFinite(width) ? width : 1)))
    const safeHeight = Math.max(1, Math.min(256, Math.trunc(Number.isFinite(height) ? height : 1)))
    const next = resizeMaze(requestRef.current, safeWidth, safeHeight)
    if (!sameRequest(requestRef.current, next)) commit(next)
    setSelectedCell((position) => ({ row: Math.min(position.row, safeHeight - 1), col: Math.min(position.col, safeWidth - 1) }))
  }

  function clearObstacles() { commit({ ...requestRef.current, obstacles: [] }); setGeneratorInfo(null) }
  function resetMaze() { commit(createDefaultMaze()); setSelectedCell({ row: 0, col: 0 }); setGeneratorInfo(null); setSeed(42) }
  function undo() {
    const previous = undoStack.current.pop()
    if (!previous) return
    redoStack.current.push(requestRef.current)
    publish(previous)
    setCanUndo(undoStack.current.length > 0)
    setCanRedo(true)
  }
  function redo() {
    const next = redoStack.current.pop()
    if (!next) return
    undoStack.current.push(requestRef.current)
    publish(next)
    setCanUndo(true)
    setCanRedo(redoStack.current.length > 0)
  }
  function randomize() {
    const generated = generateMaze(requestRef.current, seed, density)
    commit(generated)
    setGeneratorInfo(`Generated with ${MAZE_GENERATOR_VERSION} · seed ${seed} · ${density}% density. Solvability is not guaranteed.`)
  }
  function newSeed() {
    const value = new Uint32Array(1)
    crypto.getRandomValues(value)
    setSeed(value[0] ?? 0)
  }
  function importValue(text: string) {
    if (new TextEncoder().encode(text).length > 2 * 1024 * 1024) {
      setImportError('Request file exceeds the 2 MiB import limit.')
      return
    }
    try {
      const parsed = parseMazeRequest(text)
      commit(parsed)
      setImportError(null)
      setImportText('')
      setSelectedCell(parsed.start)
      setGeneratorInfo(null)
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Request could not be imported.')
    }
  }
  function exportMaze() {
    const blob = new Blob([`${JSON.stringify(requestRef.current, null, 2)}\n`], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `rattlelab-maze-${requestRef.current.width}x${requestRef.current.height}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="maze-editor" aria-label="Custom maze editor">
      <div className="editor-toolbar">
        <div className="editor-tool-group" role="group" aria-label="Maze editing tools">
          <ToolButton active={tool === 'obstacle'} label="Draw obstacle" onClick={() => setTool('obstacle')}><Paintbrush size={14} /></ToolButton>
          <ToolButton active={tool === 'erase'} label="Erase obstacle" onClick={() => setTool('erase')}><Eraser size={14} /></ToolButton>
          <ToolButton active={tool === 'start'} label="Place start" onClick={() => setTool('start')}><span className="tool-letter tool-letter--start">S</span></ToolButton>
          <ToolButton active={tool === 'destination'} label="Place destination" onClick={() => setTool('destination')}><span className="tool-letter tool-letter--goal">G</span></ToolButton>
        </div>
        <button type="button" className="editor-action" onClick={undo} disabled={!canUndo} title="Undo the last gesture"><Undo2 size={13} />Undo</button>
        <button type="button" className="editor-action" onClick={redo} disabled={!canRedo} title="Redo the last gesture"><Redo2 size={13} />Redo</button>
        <button type="button" className="editor-action" onClick={clearObstacles} title="Remove all obstacles"><Eraser size={13} />Clear</button>
        <button type="button" className="editor-action" onClick={resetMaze} title="Reset to an empty 12 by 12 custom grid"><RotateCcw size={13} />Reset maze</button>
      </div>

      <div className="editor-settings">
        <label>Rows <input aria-label="Rows" type="number" min={1} max={256} value={request.height} onChange={(event) => resize(request.width, Number(event.currentTarget.value) || 1)} /></label>
        <label>Columns <input aria-label="Columns" type="number" min={1} max={256} value={request.width} onChange={(event) => resize(Number(event.currentTarget.value) || 1, request.height)} /></label>
        <label>Size preset
          <select aria-label="Size preset" value={presetValue} onChange={(event) => {
            if (event.currentTarget.value !== 'custom') {
              const size = Number(event.currentTarget.value)
              resize(size, size)
            }
          }}>
            <option value="custom">Custom · {request.width}×{request.height}</option>
            {[8, 12, 16, 24, 32].map((size) => <option value={size} key={size}>{size}×{size}</option>)}
          </select>
        </label>
        <label className="editor-zoom">Zoom <input type="range" min={6} max={32} value={cellSize} onChange={(event) => setCellSize(Number(event.currentTarget.value))} /><span>{cellSize}px</span></label>
      </div>

      <div className="editor-generator">
        <label>Seed <input aria-label="Generator seed" type="number" min={0} max={4294967295} value={seed} onChange={(event) => setSeed(Math.max(0, Math.min(4294967295, Number(event.currentTarget.value) || 0)))} /></label>
        <button type="button" className="editor-action" onClick={newSeed}>New seed</button>
        <label className="editor-density">Density <input aria-label="Obstacle density" type="range" min={0} max={70} value={density} onChange={(event) => setDensity(Number(event.currentTarget.value))} /><span>{density}%</span></label>
        <button type="button" className="editor-action editor-action--accent" onClick={randomize}><Shuffle size={13} />Randomize</button>
        <span className="editor-subtle">{MAZE_GENERATOR_VERSION}</span>
      </div>
      {generatorInfo && <p className="editor-notice" role="status">{generatorInfo}</p>}

      <div className="editor-board-frame">
        <div ref={viewportRef} className="editor-board-viewport" aria-label="Scrollable maze canvas">
          <canvas
            ref={canvasRef}
            className="editor-canvas"
            role="grid"
            tabIndex={0}
            aria-label={`${request.height} rows by ${request.width} columns. ${tool.replace('_', ' ')} tool selected.`}
            aria-describedby="maze-editor-selection"
            aria-rowcount={request.height}
            aria-colcount={request.width}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishGesture}
            onPointerCancel={finishGesture}
            onKeyDown={handleKeyDown}
          />
        </div>
      </div>
      <div className="editor-footer">
        <span>{request.height} rows × {request.width} columns · {request.obstacles.length.toLocaleString()} obstacles</span>
        <span id="maze-editor-selection" aria-live="polite">Selected ({selectedCell.row}, {selectedCell.col}) · {toolLabel(tool)} · {obstacleSet.has(keyOf(selectedCell)) ? 'obstacle' : 'open'} cell</span>
        <span className="editor-subtle">Drag to edit · Arrow keys move · Space applies tool</span>
      </div>
      <div className="editor-legend" aria-label="Editor legend">
        <span><i className="editor-swatch editor-swatch--start" />Start</span>
        <span><i className="editor-swatch editor-swatch--goal" />Destination</span>
        <span><i className="editor-swatch editor-swatch--obstacle" />Obstacle</span>
      </div>

      <details className="editor-import-export">
        <summary>Import / export request JSON</summary>
        <div className="editor-import-export__body">
          <label>Duplicate a preset
            <select aria-label="Preset to duplicate" defaultValue="obstacle-detour" onChange={(event) => {
              const selected = fixtures.find((fixture) => fixture.id === event.currentTarget.value)
              if (selected) onDuplicateFixture(duplicateFixture(selected))
            }}>
              {fixtures.map((fixture) => <option value={fixture.id} key={fixture.id}>{fixture.name}</option>)}
            </select>
          </label>
          <div className="editor-import-export__actions">
            <button type="button" className="editor-action" onClick={exportMaze}><ArrowDownToLine size={13} />Export JSON</button>
            <button type="button" className="editor-action" onClick={() => { void navigator.clipboard.writeText(`${JSON.stringify(requestRef.current, null, 2)}\n`).catch(() => setImportError('Clipboard access was denied.')) }}><ArrowDownToLine size={13} />Copy request</button>
            <label className="editor-file-button"><ArrowUpFromLine size={13} />Import file<input aria-label="Import maze JSON file" type="file" accept="application/json,.json" onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              if (!file) return
              if (file.size > 2 * 1024 * 1024) { setImportError('Request file exceeds the 2 MiB import limit.'); return }
              void file.text().then(importValue)
              event.currentTarget.value = ''
            }} /></label>
          </div>
          <label>Paste request JSON<textarea aria-label="Paste request JSON" value={importText} onChange={(event) => setImportText(event.currentTarget.value)} rows={4} placeholder="Paste a pathfinding request v1 JSON object" /></label>
          <button type="button" className="editor-action editor-action--accent" onClick={() => importValue(importText)}>Import pasted request</button>
          {importError && <p className="editor-error" role="alert">{importError}</p>}
          <p className="editor-subtle">Only the request v1 contract is imported or exported. Execution results, traces and proof evidence are not included.</p>
        </div>
      </details>
    </section>
  )
}

function ToolButton({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={`editor-tool ${active ? 'editor-tool--active' : ''}`} aria-pressed={active} title={label} aria-label={label} onClick={onClick}>{children}<span className="editor-tool__label">{label}</span></button>
}

function toolLabel(tool: EditorTool): string {
  return ({ obstacle: 'draw obstacle', erase: 'erase obstacle', start: 'place start', destination: 'place destination' })[tool]
}

function applyToolToRequest(request: PathfindingRequest, position: Position, tool: EditorTool): PathfindingRequest {
  const isEndpoint = (request.start.row === position.row && request.start.col === position.col) || (request.destination.row === position.row && request.destination.col === position.col)
  const existingIndex = request.obstacles.findIndex((obstacle) => obstacle.row === position.row && obstacle.col === position.col)
  if (tool === 'obstacle') {
    return isEndpoint || existingIndex >= 0 ? request : { ...request, obstacles: [...request.obstacles, position] }
  }
  if (tool === 'erase') return existingIndex < 0 ? request : { ...request, obstacles: request.obstacles.filter((_, index) => index !== existingIndex) }
  const endpoint = tool === 'start' ? { start: position } : { destination: position }
  return { ...request, ...endpoint, obstacles: request.obstacles.filter((obstacle) => obstacle.row !== position.row || obstacle.col !== position.col) }
}
