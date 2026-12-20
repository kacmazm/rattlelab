import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Clipboard,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
  Waypoints,
} from 'lucide-react'
import { MazeGrid } from '../components/MazeGrid'
import { MazeEditor } from '../components/MazeEditor'
import { PageHeading } from '../components/ui/PageHeading'
import { Panel } from '../components/ui/Panel'
import type { EngineExecution, MazeFixture, PathfindingRequest, Position, TraceRecord } from '../types'

interface LaboratoryPageProps {
  fixture: MazeFixture
  mazeMode: 'preset' | 'custom'
  customMaze: PathfindingRequest
  onMazeModeChange: (mode: 'preset' | 'custom') => void
  onCustomMazeChange: (request: PathfindingRequest) => void
  onFixtureChange: (fixtureId: string) => void
  onReset: () => void
  onRun: (request: PathfindingRequest) => void
  runState: 'idle' | 'running' | 'complete' | 'error'
  execution: EngineExecution | null
  executionError: string | null
  presentationMode: boolean
  onTogglePresentation: () => void
}

const properties = [
  'Boundary safety',
  'Obstacle avoidance',
  'Valid adjacent movement',
  'Path continuity',
  'Correct endpoints',
  'Unreachable handling',
  'Termination',
  'Shortest-path optimality',
]

type InspectorId = 'runtime' | 'queue' | 'operation' | 'neighbors' | 'parents' | 'log' | 'cell'

interface TraceFrame {
  states: Map<string, string>
  queue: Position[]
  parents: Map<string, Position>
  current: Position | null
  neighbor: { position: Position; decision: 'accepted' | 'rejected' } | null
  path: Position[]
}

function traceKey(position: Position): string {
  return `${position.row},${position.col}`
}

function formatCell(position: Position | null): string {
  return position ? `(${position.row}, ${position.col})` : '—'
}

export function LaboratoryPage({
  fixture,
  mazeMode,
  customMaze,
  onMazeModeChange,
  onCustomMazeChange,
  onFixtureChange,
  onReset,
  onRun,
  runState,
  execution,
  executionError,
  presentationMode,
  onTogglePresentation,
}: LaboratoryPageProps) {
  const [selectedCell, setSelectedCell] = useState<Position | null>(null)
  const [copied, setCopied] = useState(false)
  const [activeInspector, setActiveInspector] = useState<InspectorId>('runtime')
  const [traceCursor, setTraceCursor] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [playbackElapsedMs, setPlaybackElapsedMs] = useState<number | null>(null)
  const playbackStartedAt = useRef<number | null>(null)
  const playbackElapsedBase = useRef(0)
  const activeMaze = useMemo<MazeFixture>(() => mazeMode === 'custom'
    ? { id: 'custom', name: 'Custom maze', description: 'User-edited pathfinding request.', request: customMaze }
    : fixture, [mazeMode, customMaze, fixture])
  const { request } = activeMaze
  const obstacleDensity = Math.round((request.obstacles.length / (request.width * request.height)) * 100)
  const traceEvents = useMemo(() => execution?.trace?.events ?? [], [execution?.trace?.events])
  const traceFrame = useMemo(() => buildTraceFrame(traceEvents, traceCursor, request.width, request.height), [traceEvents, traceCursor, request.width, request.height])
  const currentEvent = traceEvents[traceCursor] ?? null

  useEffect(() => {
    if (!playing || traceEvents.length === 0) return
    const timer = window.setTimeout(() => {
      if (traceCursor + 1 >= traceEvents.length) {
        setPlaying(false)
        const elapsed = playbackElapsedBase.current + (playbackStartedAt.current === null ? 0 : performance.now() - playbackStartedAt.current)
        setPlaybackElapsedMs(elapsed)
        playbackElapsedBase.current = elapsed
        playbackStartedAt.current = null
        return
      }
      setTraceCursor((cursor) => Math.min(cursor + 1, traceEvents.length - 1))
    }, 140 / playbackSpeed)
    return () => window.clearTimeout(timer)
  }, [playing, traceCursor, traceEvents.length, playbackSpeed])

  async function copyRequest() {
    try {
      await navigator.clipboard.writeText(`${JSON.stringify(request, null, 2)}\n`)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  function resetView() {
    setSelectedCell(null)
    setActiveInspector('runtime')
    setTraceCursor(0)
    setPlaying(false)
    setPlaybackElapsedMs(null)
    playbackElapsedBase.current = 0
    playbackStartedAt.current = null
    onReset()
  }

  function handleRun() {
    setTraceCursor(0)
    setPlaying(false)
    setPlaybackElapsedMs(null)
    playbackElapsedBase.current = 0
    playbackStartedAt.current = null
    onRun(request)
  }

  function startPlayback() {
    if (!traceEvents.length) return
    if (traceCursor >= traceEvents.length - 1) setTraceCursor(0)
    playbackStartedAt.current = performance.now()
    setPlaying(true)
  }

  function pausePlayback() {
    if (playbackStartedAt.current !== null) {
      playbackElapsedBase.current += performance.now() - playbackStartedAt.current
      playbackStartedAt.current = null
      setPlaybackElapsedMs(playbackElapsedBase.current)
    }
    setPlaying(false)
  }

  function stepPlayback(delta: -1 | 1) {
    pausePlayback()
    setTraceCursor((cursor) => Math.min(Math.max(cursor + delta, 0), Math.max(0, traceEvents.length - 1)))
  }

  function restartPlayback() {
    pausePlayback()
    playbackStartedAt.current = null
    playbackElapsedBase.current = 0
    setPlaybackElapsedMs(null)
    setTraceCursor(0)
  }

  return (
    <div className="page-stack laboratory-page">
      <PageHeading
        eyebrow="RattleLab / Laboratory"
        title="Pathfinding"
        description="Breadth-first search"
        action={
          <div className="lab-heading-actions">
            <button className="quiet-button presentation-toggle" type="button" onClick={onTogglePresentation}>
              <Waypoints size={15} />{presentationMode ? 'Exit presentation' : 'Presentation'}
            </button>
            <button className="quiet-button run-unavailable" type="button" onClick={handleRun} disabled={runState === 'running'}><Play size={13} />{runState === 'running' ? 'Running…' : 'Run Rust'}</button>
          </div>
        }
      />

      <div className="lab-toolbar">
        <span className="toolbar-value mono">{request.width} × {request.height}</span>
        <span className="toolbar-value">4 directions</span>
        <span className="toolbar-value">No fault</span>
        <span className="toolbar-spacer" />
        <button className="toolbar-action" type="button" onClick={resetView}><RotateCcw size={13} />Reset</button>
        <div className="lab-mode-switch" role="group" aria-label="Experiment mode">
          <button type="button" aria-pressed={mazeMode === 'preset'} className={mazeMode === 'preset' ? 'lab-mode-switch__active' : ''} onClick={() => onMazeModeChange('preset')}>Presets</button>
          <button type="button" aria-pressed={mazeMode === 'custom'} className={mazeMode === 'custom' ? 'lab-mode-switch__active' : ''} onClick={() => onMazeModeChange('custom')}>Custom</button>
        </div>
        {mazeMode === 'preset' && <select
          className="field-control toolbar-fixture"
          id="fixture-select"
          aria-label="Fixture"
          value={fixture.id}
          onChange={(event) => {
            setSelectedCell(null)
            setTraceCursor(0)
            setPlaying(false)
            setPlaybackElapsedMs(null)
            onFixtureChange(event.currentTarget.value)
          }}
        >
          <option value="obstacle-detour">Obstacle detour</option>
          <option value="boundary-start">Boundary start</option>
          <option value="straight-line">Straight line</option>
          <option value="unreachable">Unreachable destination</option>
          <option value="equal-endpoints">Equal endpoints</option>
          <option value="depth-first-counterexample">Depth-first counterexample</option>
        </select>}
        <button className="toolbar-action" type="button" onClick={copyRequest}>
          {copied ? <Check size={13} /> : <Clipboard size={13} />}{copied ? 'Copied' : 'Copy input'}
        </button>
        <details className="fixture-details">
          <summary>Details</summary>
          <div className="fixture-details-content">
            <span>Source</span><code>{mazeMode === 'preset' ? `tests/fixtures/${fixture.id}.request.json` : 'Custom request v1'}</code>
            <span>Obstacle density</span><code>{obstacleDensity}% · {mazeMode === 'preset' ? 'fixed fixture' : 'custom request'}</code>
            <span>Start → destination</span><code>{formatCell(request.start)} → {formatCell(request.destination)}</code>
            <span>Random seed</span><code>Not set · deterministic input</code>
            <span>Fault injection</span><code aria-label="Fault injection unavailable">Unavailable — no mutation executed</code>
          </div>
        </details>
      </div>

      {mazeMode === 'custom' && <MazeEditor request={customMaze} onRequestChange={onCustomMazeChange} onDuplicateFixture={(next) => onCustomMazeChange(next)} />}

      <div className="laboratory-layout">
        <div className="laboratory-main">
          <div className="engine-grid">
            <Panel className="engine-panel engine-panel--rust" labelledBy="rust-engine-title">
              <div className="engine-header">
                <div className="engine-name">
                  <span className="engine-mark engine-mark--rust" aria-hidden="true" />
                  <h2 id="rust-engine-title">Rust</h2>
                </div>
                <span className="engine-state">{execution ? 'Actual execution' : 'Fixture preview'}</span>
              </div>
              <MazeGrid
                fixture={activeMaze}
                showExpectedPath={mazeMode === 'preset' && !execution}
                pathOverride={execution?.result.status === 'found' ? traceFrame.path : execution ? [] : undefined}
                pathEvidence={execution ? 'execution' : mazeMode === 'preset' ? 'fixture' : 'custom'}
                traceStates={execution ? traceFrame.states : undefined}
                activeNeighbor={traceFrame.neighbor}
                engine="rust"
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
              />
              <EngineMetrics
                values={[
                  { label: 'Path length', value: execution ? execution.result.status === 'unreachable' ? 'Unreachable' : execution.result.status === 'invalid_input' ? `Invalid · ${execution.result.error_code}` : `${execution.result.moves} moves` : mazeMode === 'preset' ? expectedPathLength(fixture) : '—' },
                  { label: 'Discovered', value: execution?.metrics ? String(execution.metrics.visited_cell_count) : '—' },
                  { label: 'Max queue', value: execution?.metrics ? String(execution.metrics.max_queue_size) : '—' },
                  { label: 'Duration', value: execution?.metrics ? `${formatDuration(execution.metrics.algorithm_duration_ns)} · Rust` : '—' },
                ]}
              />
              <div className="engine-caption">
                <span className="caption-marker caption-marker--rust" />
                {execution ? `Rust process · ${execution.result.status.replace('_', ' ')}` : mazeMode === 'preset' ? 'Fixture expectation · not executed' : 'Custom request · not executed'}
              </div>
              {execution?.metrics?.instrumented_algorithm_duration_ns !== undefined && <div className="trace-timing-row" aria-label="Traced execution timing">
                <span>Uninstrumented <code>{formatDuration(execution.metrics.uninstrumented_algorithm_duration_ns ?? execution.metrics.algorithm_duration_ns)}</code></span>
                <span>Instrumented <code>{formatDuration(execution.metrics.instrumented_algorithm_duration_ns)}</code></span>
                <span>Trace collection <code>{execution.metrics.trace_collection_duration_ns === null || execution.metrics.trace_collection_duration_ns === undefined ? '—' : formatDuration(execution.metrics.trace_collection_duration_ns)}</code></span>
                <span>Traced run · benchmark excluded</span>
              </div>}
            </Panel>

            <Panel className="engine-panel engine-panel--rattle" labelledBy="rattle-engine-title">
              <div className="engine-header">
                <div className="engine-name">
                  <span className="engine-mark engine-mark--rattle" aria-hidden="true" />
                  <h2 id="rattle-engine-title">Rattle</h2>
                </div>
                <span className="engine-state engine-state--pending">Compiler pending · {mazeMode === 'preset' ? 'fixture preview' : 'input preview'}</span>
              </div>
              <MazeGrid
                fixture={activeMaze}
                showExpectedPath={false}
                engine="rattle"
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
              />
              <EngineMetrics
                values={[
                  { label: 'Path length', value: '—' },
                  { label: 'Discovered', value: '—' },
                  { label: 'Max queue', value: '—' },
                  { label: 'Duration', value: '—' },
                ]}
              />
            </Panel>
          </div>

          {execution?.trace && <section className="trace-playback" aria-label="Recorded execution playback">
            <div className="trace-playback__header">
              <div><strong>Execution trace</strong><span>{execution.trace.complete ? 'Recorded · complete' : execution.trace.truncated ? `Recorded · truncated · ${execution.trace.dropped_event_count.toLocaleString()} events omitted` : 'Recorded · incomplete'}</span></div>
              <span className="trace-playback__progress">{traceEvents.length ? `${(traceCursor + 1).toLocaleString()} / ${traceEvents.length.toLocaleString()} events` : 'No trace events'}</span>
            </div>
            <div className="trace-playback__controls">
              <button type="button" className="trace-control" aria-label="Restart playback" disabled={!traceEvents.length} onClick={restartPlayback}><RotateCcw size={14} /></button>
              <button type="button" className="trace-control" aria-label="Step backward" disabled={!traceEvents.length || traceCursor === 0} onClick={() => stepPlayback(-1)}><StepBack size={14} /></button>
              <button type="button" className="trace-control trace-control--primary" aria-label={playing ? 'Pause playback' : 'Play playback'} disabled={!traceEvents.length} onClick={playing ? pausePlayback : startPlayback}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
              <button type="button" className="trace-control" aria-label="Step forward" disabled={!traceEvents.length || traceCursor >= traceEvents.length - 1} onClick={() => stepPlayback(1)}><StepForward size={14} /></button>
              <label className="trace-speed">Playback speed
                <select value={playbackSpeed} onChange={(event) => setPlaybackSpeed(Number(event.currentTarget.value))}>
                  <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
                </select>
              </label>
              <span className="trace-playback__elapsed">{playbackElapsedMs === null ? 'Playback duration —' : `Playback ${formatPlaybackDuration(playbackElapsedMs)}`}</span>
            </div>
            <input className="trace-timeline" type="range" min={0} max={Math.max(traceEvents.length - 1, 0)} value={Math.min(traceCursor, Math.max(traceEvents.length - 1, 0))} aria-label="Trace timeline" disabled={!traceEvents.length} onChange={(event) => { pausePlayback(); setTraceCursor(Number(event.currentTarget.value)) }} />
            <div className="trace-playback__current">
              <span>{currentEvent ? describeTraceEvent(currentEvent) : execution.trace.diagnostic ?? 'No recorded trace is available for this input.'}</span>
              <code>{currentEvent ? `#${currentEvent.sequence} · ${formatCurrentCell(currentEvent)}` : '—'}</code>
            </div>
            <small>Playback pacing is independent of Rust algorithm timing. Events are recorded after execution, not streamed live.</small>
          </section>}

          <section className="inspection-region" aria-label="Experiment inspection">
            <div className="inspection-tabs" role="tablist" aria-label="Inspection panels">
              {([
                ['runtime', 'Runtime validation'], ['queue', 'FIFO queue'], ['operation', 'Current operation'],
                ['neighbors', 'Neighbor evaluation'], ['parents', 'Parents'], ['cell', 'Cell inspector'], ['log', 'Execution log'],
              ] as Array<[InspectorId, string]>).map(([id, label]) => <button key={id} role="tab" aria-selected={activeInspector === id} className={activeInspector === id ? 'inspection-tab inspection-tab--active' : 'inspection-tab'} onClick={() => setActiveInspector(id)}>{label}</button>)}
            </div>
            {activeInspector === 'runtime' && <div className="inspection-content property-grid" role="tabpanel">
              <div className="runtime-evidence-label">Interactive runtime checks · not formal proofs</div>
              {properties.map((property) => {
                const passed = execution?.runtimeValidation?.status === 'passed' && execution.runtimeValidation.properties.includes(propertyKeys[property] ?? '')
                return <div className="property-item" key={property}><span>{property}</span><span className="property-state" aria-label={passed ? 'Passed by Rust runtime validator' : 'Not evaluated'}>{passed ? 'Passed' : '—'}</span></div>
              })}
            </div>}
            {activeInspector === 'queue' && <div className="inspection-content trace-inspector" role="tabpanel">
              <div className="trace-inspector__summary"><strong>FIFO queue</strong><span>{traceFrame.queue.length.toLocaleString()} currently queued</span></div>
              {traceFrame.queue.length ? <ol className="trace-queue-list">{traceFrame.queue.slice(0, 48).map((position, index) => <li key={`${traceKey(position)}-${index}`}><code>{formatCell(position)}</code><span>{index === 0 ? 'next dequeue' : `queue position ${index + 1}`}</span></li>)}</ol> : <span>No cells are queued at this event.</span>}
              {traceFrame.queue.length > 48 && <span>{(traceFrame.queue.length - 48).toLocaleString()} more queued cells omitted from this compact view.</span>}
            </div>}
            {activeInspector === 'operation' && <div className="inspection-content trace-inspector" role="tabpanel">
              <strong>{currentEvent ? describeTraceEvent(currentEvent) : 'No event selected'}</strong>
              {currentEvent && <><code>sequence {currentEvent.sequence} · {currentEvent.event.type}</code><pre>{JSON.stringify(currentEvent.event.data, null, 2)}</pre></>}
              {currentEvent && <span>Current cell: {formatCurrentCell(currentEvent)}</span>}
            </div>}
            {activeInspector === 'neighbors' && <div className="inspection-content trace-inspector" role="tabpanel">
              {currentEvent?.event.type === 'neighbor_evaluated' ? <><strong>{currentEvent.event.data.reason.replaceAll('_', ' ')}</strong><code>{formatCell(currentEvent.event.data.from)} → ({currentEvent.event.data.candidate.row}, {currentEvent.event.data.candidate.col})</code><span>{currentEvent.event.data.decision === 'accepted' ? 'Accepted for discovery.' : `Rejected: ${currentEvent.event.data.reason.replaceAll('_', ' ')}.`}</span></> : <span>Select a neighbor_evaluated event in the trace timeline to inspect the decision.</span>}
            </div>}
            {activeInspector === 'parents' && <div className="inspection-content trace-inspector" role="tabpanel">
              <div className="trace-inspector__summary"><strong>Parent assignments</strong><span>{traceFrame.parents.size.toLocaleString()} recorded</span></div>
              {[...traceFrame.parents.entries()].slice(-40).reverse().map(([position, parent]) => <div className="trace-parent-row" key={position}><code>{position}</code><span>←</span><code>{formatCell(parent)}</code></div>)}
              {!traceFrame.parents.size && <span>No parent has been assigned by this event.</span>}
            </div>}
            {activeInspector === 'log' && <div className="inspection-content execution-log" role="tabpanel">
              {runState === 'idle' && <span>No engine process has been started from this interface.</span>}
              {runState === 'running' && <span>Starting the local Rust release process…</span>}
              {runState === 'error' && <span role="alert">{executionError ?? 'Engine execution failed.'}</span>}
              {runState === 'complete' && execution && <><strong>Rust release process · {execution.result.status}</strong><code>{`status=${execution.result.status}`}</code>{execution.metrics && <code>{`visited=${execution.metrics.visited_cell_count} max_queue=${execution.metrics.max_queue_size} uninstrumented_algorithm_ns=${execution.metrics.algorithm_duration_ns}`}</code>}{execution.runtimeValidation && <code>{`runtime_validation=${execution.runtimeValidation.status} properties=${execution.runtimeValidation.properties.join(',')}`}</code>}{execution.trace?.diagnostic && <code>{`trace=${execution.trace.diagnostic}`}</code>}{traceEvents.slice(Math.max(0, traceCursor - 11), traceCursor + 1).map((record) => <code key={record.sequence}>{`#${record.sequence} ${describeTraceEvent(record)}`}</code>)}{execution.stderr.split('\n').filter((line) => line && !line.startsWith('rattlelab-metrics:') && !line.startsWith('rattlelab-trace-meta:') && !line.startsWith('rattlelab-validation:')).map((line, index) => <code key={`stderr-${index}`}>{line}</code>)}</>}
            </div>}
            {activeInspector === 'cell' && <div className="inspection-content cell-inspector" role="tabpanel"><code>{formatCell(selectedCell)}</code><span>{selectedCell ? traceFrame.states.get(traceKey(selectedCell)) ?? describeCell(fixture, selectedCell) : 'Select a cell in either grid to inspect its fixture or recorded trace state.'}</span>{selectedCell && traceFrame.parents.has(traceKey(selectedCell)) && <span>Parent: {formatCell(traceFrame.parents.get(traceKey(selectedCell)) ?? null)}</span>}</div>}
          </section>
        </div>
      </div>
    </div>
  )
}

function EngineMetrics({ values }: { values: Array<{ label: string; value: string }> }) {
  return (
    <div className="engine-metrics" aria-label="Engine metrics">
      {values.map(({ label, value }) => (
        <div className="engine-metric" key={label}>
          <span>{label}</span>
          <strong className={value === '—' ? 'engine-metric__value engine-metric__value--unavailable' : 'engine-metric__value'} aria-label={value === '—' ? `${label} unavailable` : undefined}>{value}</strong>
        </div>
      ))}
    </div>
  )
}

function formatDuration(nanoseconds: number): string {
  if (nanoseconds < 1_000) return `${nanoseconds} ns`
  if (nanoseconds < 1_000_000) return `${(nanoseconds / 1_000).toFixed(1)} μs`
  return `${(nanoseconds / 1_000_000).toFixed(2)} ms`
}

function formatPlaybackDuration(milliseconds: number): string {
  return milliseconds < 1000 ? `${Math.round(milliseconds)} ms` : `${(milliseconds / 1000).toFixed(2)} s`
}

function formatCurrentCell(record: TraceRecord): string {
  const { type, data } = record.event
  if (type === 'neighbor_evaluated') return `from ${formatCell(data.from)} to (${data.candidate.row}, ${data.candidate.col})`
  if (type === 'search_started') return `${formatCell(data.start)} → ${formatCell(data.destination)}`
  if ('position' in data) return formatCell(data.position)
  if ('destination' in data) return formatCell(data.destination)
  return data.status
}

function describeTraceEvent(record: TraceRecord): string {
  const { type, data } = record.event
  switch (type) {
    case 'search_started': return `Search initialized on ${data.width} × ${data.height} grid`
    case 'cell_discovered': return `${data.role} cell discovered at ${formatCell(data.position)}`
    case 'queue_enqueued': return `Enqueued ${formatCell(data.position)} · queue ${data.queue_size}`
    case 'queue_dequeued': return `Dequeued ${formatCell(data.position)} · queue ${data.queue_size}`
    case 'cell_processing_started': return `Processing ${formatCell(data.position)}`
    case 'cell_processing_completed': return `Finished ${formatCell(data.position)}`
    case 'neighbor_evaluated': return `${formatCell(data.from)} → (${data.candidate.row}, ${data.candidate.col}) · ${data.reason.replaceAll('_', ' ')}`
    case 'parent_assigned': return `Parent of ${formatCell(data.position)} is ${formatCell(data.parent)}`
    case 'destination_discovered': return `Destination discovered from ${formatCell(data.parent)}`
    case 'path_reconstruction_started': return `Reconstructing path to ${formatCell(data.destination)}`
    case 'path_step': return `Path step ${data.index + 1} at ${formatCell(data.position)}`
    case 'search_completed': return `Search ${data.status} · ${data.visited_cell_count} discovered`
  }
}

function buildTraceFrame(records: TraceRecord[], cursor: number, width: number, height: number): TraceFrame {
  const states = new Map<string, string>()
  const queue: Position[] = []
  const parents = new Map<string, Position>()
  const path: Position[] = []
  let queueHead = 0
  let current: Position | null = null
  let neighbor: TraceFrame['neighbor'] = null

  for (const record of records.slice(0, Math.min(cursor + 1, records.length))) {
    const { type, data } = record.event
    switch (type) {
      case 'cell_discovered': states.set(traceKey(data.position), 'discovered'); break
      case 'queue_enqueued':
        queue.push(data.position)
        states.set(traceKey(data.position), 'queued')
        break
      case 'queue_dequeued':
        queueHead = Math.min(queueHead + 1, queue.length)
        states.set(traceKey(data.position), 'discovered')
        break
      case 'cell_processing_started':
        current = data.position
        neighbor = null
        states.set(traceKey(data.position), 'processing')
        break
      case 'cell_processing_completed':
        states.set(traceKey(data.position), 'processed')
        if (current && samePosition(current, data.position)) current = null
        break
      case 'neighbor_evaluated':
        if (data.candidate.row >= 0 && data.candidate.col >= 0 && data.candidate.row < height && data.candidate.col < width) {
          neighbor = { position: data.candidate, decision: data.decision }
        } else neighbor = null
        break
      case 'parent_assigned': parents.set(traceKey(data.position), data.parent); break
      case 'path_step':
        path.push(data.position)
        states.set(traceKey(data.position), 'final-path')
        break
      default: break
    }
  }
  return { states, queue: queue.slice(queueHead), parents, current, neighbor, path }
}

const propertyKeys: Record<string, string> = {
  'Boundary safety': 'boundary_safety',
  'Obstacle avoidance': 'obstacle_avoidance',
  'Valid adjacent movement': 'valid_adjacent_movement',
  'Path continuity': 'path_continuity',
  'Correct endpoints': 'correct_endpoints',
  'Unreachable handling': 'unreachable_handling',
  Termination: 'termination',
  'Shortest-path optimality': 'shortest_path_optimality',
}

function expectedPathLength(fixture: MazeFixture): string {
  if (!fixture.expected) return '—'
  if (fixture.expected.status === 'unreachable') return 'Unreachable*'
  if (fixture.expected.moves === null) return 'Unavailable'
  return `${fixture.expected.moves} moves*`
}

function describeCell(fixture: MazeFixture, position: Position): string {
  const { request, expected } = fixture
  if (samePosition(position, request.start)) return 'Start'
  if (samePosition(position, request.destination)) return 'Destination'
  if (request.obstacles.some((obstacle) => samePosition(obstacle, position))) return 'Obstacle'
  if (expected?.path?.some((point) => samePosition(point, position))) {
    return 'Fixture expected path cell'
  }
  return 'Open cell'
}

function samePosition(first: Position, second: Position): boolean {
  return first.row === second.row && first.col === second.col
}
