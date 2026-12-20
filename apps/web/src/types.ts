export type SectionId =
  | 'laboratory'
  | 'source-code'
  | 'contracts-proofs'
  | 'fault-injection'
  | 'benchmarks'
  | 'build-provenance'
  | 'learn'
  | 'experiment-report'

export interface Position {
  row: number
  col: number
}

export interface PathfindingRequest {
  schema_version: 1
  width: number
  height: number
  start: Position
  destination: Position
  obstacles: Position[]
}

export interface FixtureResult {
  schema_version: 1
  status: 'found' | 'unreachable'
  path: Position[] | null
  moves: number | null
}

export interface MazeFixture {
  id: string
  name: string
  description: string
  request: PathfindingRequest
  expected?: FixtureResult
}

export type EngineResult =
  | { schema_version: 1; status: 'found'; path: Position[]; moves: number }
  | { schema_version: 1; status: 'unreachable'; path: null; moves: null }
  | { schema_version: 1; status: 'invalid_input'; error_code: string }

export interface EngineExecution {
  result: EngineResult
  metrics: {
    visited_cell_count: number
    path_length: number | null
    algorithm_duration_ns: number
    max_queue_size: number
    uninstrumented_algorithm_duration_ns?: number
    instrumented_algorithm_duration_ns?: number
    trace_collection_duration_ns?: number | null
  } | null
  runtimeValidation: { status: 'passed'; properties: string[] } | null
  stderr: string
  trace?: ExecutionTrace
}

export type TraceEvent =
  | { type: 'search_started'; data: { width: number; height: number; start: Position; destination: Position } }
  | { type: 'cell_discovered'; data: { position: Position; role: 'start' | 'open' | 'destination' } }
  | { type: 'queue_enqueued' | 'queue_dequeued'; data: { position: Position; queue_size: number } }
  | { type: 'cell_processing_started' | 'cell_processing_completed'; data: { position: Position } }
  | { type: 'neighbor_evaluated'; data: { from: Position; candidate: Position; decision: 'accepted' | 'rejected'; reason: 'accepted' | 'out_of_bounds' | 'obstacle' | 'already_visited' } }
  | { type: 'parent_assigned' | 'destination_discovered'; data: { position: Position; parent: Position } }
  | { type: 'path_reconstruction_started'; data: { destination: Position } }
  | { type: 'path_step'; data: { index: number; position: Position } }
  | { type: 'search_completed'; data: { status: 'found' | 'unreachable'; path_length: number | null; visited_cell_count: number; max_queue_size: number; trace_truncated: boolean; dropped_event_count: number } }

export interface TraceRecord {
  trace_version: 1
  sequence: number
  event: TraceEvent
}

export interface ExecutionTrace {
  trace_version: 1
  events: TraceRecord[]
  complete: boolean
  truncated: boolean
  dropped_event_count: number
  trace_bytes: number
  diagnostic: string | null
}

export interface SourceFile {
  id: string
  path: string
  label: string
  content: string
}
