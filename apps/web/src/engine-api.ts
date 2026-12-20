import type { EngineExecution, PathfindingRequest } from './types'

export class EngineApiError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'EngineApiError'
    this.code = code
  }
}

export async function executeRust(request: PathfindingRequest, signal?: AbortSignal): Promise<EngineExecution> {
  let response: Response
  try {
    response = await fetch('/api/run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new EngineApiError('service_unavailable', 'Local Rust adapter is unavailable. Start the engine service and try again.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const error = typeof payload === 'object' && payload !== null && 'error' in payload ? payload.error : null
    const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string' ? error.code : 'engine_failed'
    const message = typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string' ? error.message : `Rust adapter returned HTTP ${response.status}`
    throw new EngineApiError(code, message)
  }
  if (!isEngineExecution(payload)) throw new EngineApiError('invalid_engine_response', 'The local adapter returned an invalid response shape.')
  return payload
}

function isEngineExecution(value: unknown): value is EngineExecution {
  if (typeof value !== 'object' || value === null || !('result' in value) || !('metrics' in value) || !('runtimeValidation' in value) || !('stderr' in value)) return false
  const execution = value as Record<string, unknown>
  if (typeof execution.stderr !== 'string') return false
  const result = execution.result
  if (typeof result !== 'object' || result === null) return false
  const resultRecord = result as Record<string, unknown>
  if (typeof resultRecord.status !== 'string' || resultRecord.schema_version !== 1) return false
  const resultValid =
    (resultRecord.status === 'found' && Array.isArray(resultRecord.path) && typeof resultRecord.moves === 'number') ||
    (resultRecord.status === 'unreachable' && resultRecord.path === null && resultRecord.moves === null) ||
    (resultRecord.status === 'invalid_input' && typeof resultRecord.error_code === 'string')
  if (!resultValid) return false
  if (typeof execution.trace !== 'object' || execution.trace === null) return false
  const trace = execution.trace as Record<string, unknown>
  return trace.trace_version === 1 && Array.isArray(trace.events) && typeof trace.complete === 'boolean' && typeof trace.truncated === 'boolean' && typeof trace.trace_bytes === 'number'
}
