import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.location.hash = ''
})

describe('RattleLab frontend foundation', () => {
  it('labels the Rust path as fixture expectation and keeps Rattle pending', () => {
    render(<App />)

    expect(screen.getByText('Fixture expectation · not executed')).toBeInTheDocument()
    expect(screen.getByText('Compiler pending · fixture preview')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /5 by 5 rust fixture preview/ })).toBeInTheDocument()
    const rustGrid = screen.getByRole('group', { name: /5 by 5 rust fixture preview/ })
    expect(within(rustGrid).getByRole('button', { name: 'Row 2, column 0: start' })).toBeInTheDocument()
    expect(within(rustGrid).getByRole('button', { name: 'Row 2, column 4: goal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Verification' })).toBeInTheDocument()
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    expect(screen.queryByText(/Execution time\s+\d/)).not.toBeInTheDocument()
  })

  it('changes the shared fixture preview without claiming an engine run', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Fixture'), { target: { value: 'straight-line' } })

    expect(screen.getAllByText('Straight line').length).toBeGreaterThan(0)
    expect(screen.getByText('Fixture expectation · not executed')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Run Rust' })).toBeEnabled()
  })

  it('renders actual Rust execution metrics, path, and runtime validation evidence', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      result: { schema_version: 1, status: 'found', path: [{ row: 2, col: 0 }, { row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }, { row: 1, col: 4 }, { row: 2, col: 4 }], moves: 6 },
      metrics: { visited_cell_count: 19, path_length: 6, algorithm_duration_ns: 8500, max_queue_size: 5 },
      runtimeValidation: { status: 'passed', properties: ['boundary_safety', 'obstacle_avoidance', 'valid_adjacent_movement', 'path_continuity', 'correct_endpoints', 'move_count_consistency'] },
      stderr: 'rattlelab-metrics:{"visited_cell_count":19}\nrattlelab-validation:{"status":"passed"}',
      trace: { trace_version: 1, events: [], complete: true, truncated: false, dropped_event_count: 0, trace_bytes: 0, diagnostic: null },
    }), { status: 200, headers: { 'content-type': 'application/json' } })))
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Run Rust' }))

    expect(await screen.findByText('Rust process · found')).toBeInTheDocument()
    expect(screen.getByText('19')).toBeInTheDocument()
    expect(screen.getByText('8.5 μs · Rust')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /rust execution result/ })).toBeInTheDocument()
    expect(screen.getAllByLabelText('Passed by Rust runtime validator')).toHaveLength(5)
    expect(screen.queryByText('Fixture expectation · not executed')).not.toBeInTheDocument()
  })

  it('plays a recorded trace and exposes queue and neighbor inspection without claiming live streaming', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      result: { schema_version: 1, status: 'found', path: [{ row: 2, col: 0 }, { row: 1, col: 0 }], moves: 1 },
      metrics: { visited_cell_count: 2, path_length: 1, algorithm_duration_ns: 500, max_queue_size: 1, uninstrumented_algorithm_duration_ns: 500, instrumented_algorithm_duration_ns: 600, trace_collection_duration_ns: 100 },
      runtimeValidation: { status: 'passed', properties: ['boundary_safety'] },
      stderr: '',
      trace: { trace_version: 1, complete: true, truncated: false, dropped_event_count: 0, trace_bytes: 320, diagnostic: null, events: [
        { trace_version: 1, sequence: 0, event: { type: 'search_started', data: { width: 5, height: 5, start: { row: 2, col: 0 }, destination: { row: 2, col: 4 } } } },
        { trace_version: 1, sequence: 1, event: { type: 'neighbor_evaluated', data: { from: { row: 2, col: 0 }, candidate: { row: 1, col: 0 }, decision: 'accepted', reason: 'accepted' } } },
        { trace_version: 1, sequence: 2, event: { type: 'search_completed', data: { status: 'found', path_length: 1, visited_cell_count: 2, max_queue_size: 1, trace_truncated: false, dropped_event_count: 0 } } },
      ] },
    }), { status: 200, headers: { 'content-type': 'application/json' } })))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Run Rust' }))
    expect(await screen.findByText('Search initialized on 5 × 5 grid')).toBeInTheDocument()
    expect(screen.getByText(/Events are recorded after execution, not streamed live/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Step forward' }))
    expect(screen.getByText('(2, 0) → (1, 0) · accepted')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'FIFO queue' }))
    expect(screen.getByText('No cells are queued at this event.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Neighbor evaluation' }))
    expect(screen.getByText('Accepted for discovery.')).toBeInTheDocument()
  })

  it('shows an actionable local adapter error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Run Rust' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Execution log' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('service_unavailable: Local Rust adapter is unavailable')
  })

  it('shows the pending state while the Rust process request is in flight', async () => {
    let finish: (response: Response) => void = () => { throw new Error('Fetch resolver was not initialized') }
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => { finish = resolve })))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Run Rust' }))
    expect(screen.getByRole('button', { name: /Running/ })).toBeDisabled()
    finish(new Response(JSON.stringify({
      result: { schema_version: 1, status: 'unreachable', path: null, moves: null },
      metrics: { visited_cell_count: 3, path_length: null, algorithm_duration_ns: 1000, max_queue_size: 2 },
      runtimeValidation: null,
      stderr: '',
      trace: { trace_version: 1, events: [], complete: true, truncated: false, dropped_event_count: 0, trace_bytes: 0, diagnostic: null },
    }), { status: 200, headers: { 'content-type': 'application/json' } }))
    expect(await screen.findByText('Rust process · unreachable')).toBeInTheDocument()
  })

  it('sends an imported custom request to the real-engine API boundary', async () => {
    const canvasContext = {
      setTransform: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), fillText: vi.fn(),
    } as unknown as CanvasRenderingContext2D
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(canvasContext)
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      result: { schema_version: 1, status: 'unreachable', path: null, moves: null },
      metrics: { visited_cell_count: 12, path_length: null, algorithm_duration_ns: 1000, max_queue_size: 3 },
      runtimeValidation: null,
      stderr: '',
      trace: { trace_version: 1, events: [], complete: true, truncated: false, dropped_event_count: 0, trace_bytes: 0, diagnostic: null },
    }), { status: 200, headers: { 'content-type': 'application/json' } }))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    const requestField = screen.getByRole('textbox', { name: 'Paste request JSON' })
    fireEvent.change(requestField, { target: { value: '{' } })
    fireEvent.click(screen.getByRole('button', { name: 'Import pasted request' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('not valid JSON')
    expect(screen.getByText(/12 rows × 12 columns · 0 obstacles/)).toBeInTheDocument()

    const customRequest = { schema_version: 1, width: 5, height: 3, start: { row: 1, col: 0 }, destination: { row: 1, col: 4 }, obstacles: [{ row: 0, col: 2 }, { row: 1, col: 2 }, { row: 2, col: 2 }] }
    fireEvent.change(requestField, { target: { value: JSON.stringify(customRequest) } })
    fireEvent.click(screen.getByRole('button', { name: 'Import pasted request' }))
    fireEvent.click(screen.getByRole('button', { name: 'Run Rust' }))

    expect(await screen.findByText('Rust process · unreachable')).toBeInTheDocument()
    const fetchOptions = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined
    expect(JSON.parse(String(fetchOptions?.body))).toEqual(customRequest)

    const editor = screen.getByRole('grid', { name: /3 rows by 5 columns/ })
    fireEvent.keyDown(editor, { key: 'ArrowRight' })
    fireEvent.keyDown(editor, { key: ' ' })
    expect(screen.queryByText('Rust process · unreachable')).not.toBeInTheDocument()
    expect(screen.getAllByLabelText('Discovered unavailable').length).toBeGreaterThan(0)
  })

  it('clears an actual result and returns to the fixture expectation on reset', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      result: { schema_version: 1, status: 'found', path: [{ row: 2, col: 0 }, { row: 2, col: 1 }], moves: 1 },
      metrics: { visited_cell_count: 2, path_length: 1, algorithm_duration_ns: 500, max_queue_size: 1 },
      runtimeValidation: { status: 'passed', properties: ['boundary_safety'] },
      stderr: '',
      trace: { trace_version: 1, events: [], complete: true, truncated: false, dropped_event_count: 0, trace_bytes: 0, diagnostic: null },
    }), { status: 200, headers: { 'content-type': 'application/json' } })))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Run Rust' }))
    expect(await screen.findByText('Rust process · found')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByText('Fixture expectation · not executed')).toBeInTheDocument()
    expect(screen.getByText('6 moves*')).toBeInTheDocument()
  })

  it('shows imported Rust source and an unavailable Rattle pane', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /Source code/i }))

    expect(screen.getByRole('heading', { name: 'Rust reference' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Rattle implementation' })).toBeInTheDocument()
    expect(screen.getByText('No Rattle engine source yet')).toBeInTheDocument()
    expect(within(screen.getByRole('tablist', { name: 'Rust source files' })).getAllByRole('tab').length).toBeGreaterThan(1)
  })


  it('keeps benchmark results empty and explains the distinction between tests and proofs', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /Benchmarks/ }))

    expect(screen.getByRole('heading', { name: 'No benchmark run recorded' })).toBeInTheDocument()
    expect(screen.queryByText(/ms\/cell/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: /Documentation/ }))
    expect(screen.getByText(/Different methods provide different kinds of evidence/)).toBeInTheDocument()
  })
})
