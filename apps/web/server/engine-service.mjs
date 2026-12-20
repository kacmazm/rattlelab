import { createServer as createHttpServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { createInterface } from 'node:readline'

const serverDir = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(serverDir, '../../..')
const requestSchema = JSON.parse(await readFile(resolve(projectRoot, 'contracts/pathfinding-request.schema.json'), 'utf8'))
const resultSchema = JSON.parse(await readFile(resolve(projectRoot, 'contracts/pathfinding-result.schema.json'), 'utf8'))
const traceSchema = JSON.parse(await readFile(resolve(projectRoot, 'contracts/pathfinding-trace.schema.json'), 'utf8'))
const defaultBinary = resolve(projectRoot, 'engines/rust/target/release/rattlelab-rust')
const REQUEST_LIMIT = 2 * 1024 * 1024
const OUTPUT_LIMIT = 4 * 1024 * 1024
const STDERR_LIMIT = 64 * 1024
const TRACE_LIMIT = 16 * 1024 * 1024
const ENGINE_TIMEOUT_MS = 10_000

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

function schemaErrors(value, schema, rootSchema = schema, path = '$') {
  if (schema.$ref) {
    const target = schema.$ref.split('/').slice(1).reduce((node, key) => node?.[key.replaceAll('~1', '/').replaceAll('~0', '~')], rootSchema)
    return target ? schemaErrors(value, target, rootSchema, path) : [`${path}: unresolved schema reference`]
  }
  if (schema.oneOf) {
    const matching = schema.oneOf.filter((candidate) => schemaErrors(value, candidate, rootSchema, path).length === 0)
    return matching.length === 1 ? [] : [`${path}: must match exactly one result schema variant`]
  }
  const errors = schema.allOf?.flatMap((part) => schemaErrors(value, part, rootSchema, path)) ?? []
  if (schema.const !== undefined && value !== schema.const) errors.push(`${path}: must equal ${schema.const}`)
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: value is not in the allowed set`)
  const expectedTypes = Array.isArray(schema.type) ? schema.type : [schema.type]
  if (schema.type && !expectedTypes.some((type) => (
    (type === 'null' && value === null) ||
    (type === 'object' && value !== null && typeof value === 'object' && !Array.isArray(value)) ||
    (type === 'array' && Array.isArray(value)) ||
    (type === 'integer' && Number.isSafeInteger(value)) ||
    (type === 'string' && typeof value === 'string') ||
    (type === 'boolean' && typeof value === 'boolean')
  ))) return [...errors, `${path}: has an invalid type`]
  const type = Array.isArray(schema.type) ? schema.type.find((item) => item === 'null' ? value === null : item === 'integer' ? Number.isSafeInteger(value) : false) ?? schema.type[0] : schema.type
  if (type === 'object' || (schema.properties && value !== null && typeof value === 'object' && !Array.isArray(value))) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return [`${path}: must be an object`]
    for (const key of schema.required ?? []) if (!(key in value)) errors.push(`${path}.${key}: is required`)
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) if (!(key in (schema.properties ?? {}))) errors.push(`${path}.${key}: is not allowed`)
    }
    for (const [key, childSchema] of Object.entries(schema.properties ?? {})) {
      if (key in value) errors.push(...schemaErrors(value[key], childSchema, rootSchema, `${path}.${key}`))
    }
  } else if (type === 'array') {
    if (!Array.isArray(value)) return [`${path}: must be an array`]
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${path}: has too few items`)
    if (schema.uniqueItems && new Set(value.map(canonicalJson)).size !== value.length) errors.push(`${path}: items must be unique`)
    if (schema.items) value.forEach((item, index) => errors.push(...schemaErrors(item, schema.items, rootSchema, `${path}[${index}]`)))
  } else if (type === 'integer') {
    if (!Number.isSafeInteger(value)) return [`${path}: must be an integer`]
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: is below minimum ${schema.minimum}`)
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path}: is above maximum ${schema.maximum}`)
  } else if (type === 'string' && typeof value !== 'string') {
    errors.push(`${path}: must be a string`)
  } else if (type === 'boolean' && typeof value !== 'boolean') {
    errors.push(`${path}: must be a boolean`)
  }
  return errors
}

function parseDiagnostic(stderr, prefix) {
  const line = stderr.split('\n').find((entry) => entry.startsWith(prefix))
  if (!line) return null
  try { return JSON.parse(line.slice(prefix.length)) } catch { return null }
}

export function validateRequestContract(value) {
  return schemaErrors(value, requestSchema)
}

export function runEngine(request, {
  binaryPath = process.env.RATTLELAB_RUST_BIN ?? defaultBinary,
  timeoutMs = ENGINE_TIMEOUT_MS,
  signal,
  traceFile,
  traceLimitBytes = TRACE_LIMIT,
} = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const args = traceFile ? ['--trace-jsonl', traceFile, '--trace-limit-bytes', String(traceLimitBytes)] : []
    const child = spawn(binaryPath, args, { cwd: resolve(projectRoot, 'engines/rust'), shell: false, stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    let settled = false
    let timedOut = false
    const finishReject = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      rejectPromise(error)
    }
    const onAbort = () => {
      child.kill('SIGKILL')
      finishReject(Object.assign(new Error('Rust engine execution was cancelled'), { code: 'cancelled' }))
    }
    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
      finishReject(Object.assign(new Error(`Rust engine exceeded ${timeoutMs} ms timeout`), { code: 'engine_timeout' }))
    }, timeoutMs)
    if (signal?.aborted) onAbort()
    else signal?.addEventListener('abort', onAbort, { once: true })

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk) => {
      stdout += chunk
      if (Buffer.byteLength(stdout) > OUTPUT_LIMIT) {
        child.kill('SIGKILL')
        finishReject(Object.assign(new Error('Rust engine stdout exceeded the 4 MiB limit'), { code: 'output_limit' }))
      }
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk
      if (Buffer.byteLength(stderr) > STDERR_LIMIT) {
        child.kill('SIGKILL')
        finishReject(Object.assign(new Error('Rust engine stderr exceeded the 64 KiB limit'), { code: 'output_limit' }))
      }
    })
    child.on('error', (error) => finishReject(Object.assign(new Error(`Could not start Rust engine: ${error.message}`), { code: 'engine_start_failed' })))
    child.on('close', (exitCode, signal) => {
      if (settled || timedOut) return
      clearTimeout(timer)
      if (exitCode !== 0 && exitCode !== 2) {
        finishReject(Object.assign(new Error(`Rust engine exited with status ${exitCode ?? signal}`), { code: 'engine_failed', stderr }))
        return
      }
      let result
      try { result = JSON.parse(stdout) } catch {
        finishReject(Object.assign(new Error(`Rust engine returned malformed JSON (exit ${exitCode ?? signal})`), { code: 'invalid_engine_response', stderr }))
        return
      }
      const errors = schemaErrors(result, resultSchema)
      if (errors.length) {
        finishReject(Object.assign(new Error(`Rust engine response violates result contract: ${errors.join('; ')}`), { code: 'invalid_engine_response', stderr }))
        return
      }
      if (exitCode === 2 && result.status !== 'invalid_input') {
        finishReject(Object.assign(new Error(`Rust engine exited with status ${exitCode ?? signal}`), { code: 'engine_failed', stderr }))
        return
      }
      settled = true
      signal?.removeEventListener('abort', onAbort)
      const reportedValidation = parseDiagnostic(stderr, 'rattlelab-validation:')
      // The Phase 02 CLI only exits successfully after validate_result returns Ok for a found path.
      const runtimeValidation = reportedValidation ?? (exitCode === 0 && result.status === 'found'
        ? { status: 'passed', properties: ['boundary_safety', 'obstacle_avoidance', 'valid_adjacent_movement', 'path_continuity', 'correct_endpoints', 'move_count_consistency'] }
        : null)
      resolvePromise({ result, metrics: parseDiagnostic(stderr, 'rattlelab-metrics:'), runtimeValidation, stderr })
    })
    child.stdin.on('error', () => {})
    child.stdin.end(JSON.stringify(request))
  })
}

async function readValidatedTrace(traceFile, metadata) {
  let bytes = 0
  const events = []
  let expectedSequence = 0
  let complete = false
  let diagnostic = null
  try {
    const file = await stat(traceFile)
    bytes = file.size
    if (bytes > TRACE_LIMIT) throw new Error(`Trace exceeds ${TRACE_LIMIT} byte limit`)
    const lines = createInterface({ input: createReadStream(traceFile), crlfDelay: Infinity })
    for await (const line of lines) {
      if (!line) continue
      if (Buffer.byteLength(line) > 64 * 1024) throw new Error('Trace event exceeds 64 KiB line limit')
      let record
      try { record = JSON.parse(line) } catch { throw new Error('Trace contains malformed JSONL') }
      const errors = schemaErrors(record, traceSchema)
      if (errors.length) throw new Error(`Trace event violates schema: ${errors.join('; ')}`)
      if (record.sequence !== expectedSequence) throw new Error(`Trace sequence gap at ${expectedSequence}`)
      if (complete) throw new Error('Trace contains events after search_completed')
      expectedSequence += 1
      events.push(record)
      if (record.event.type === 'search_completed') complete = true
    }
  } catch (error) {
    diagnostic = error instanceof Error ? error.message : 'Trace could not be read'
  }
  const summary = events.at(-1)?.event
  const truncated = Boolean(metadata?.truncated || summary?.type !== 'search_completed' || summary?.data?.trace_truncated || diagnostic)
  if (!complete && !diagnostic) diagnostic = 'Trace ended before its search_completed event'
  if (metadata && (metadata.trace_version !== 1 || metadata.bytes_written !== bytes || !Number.isSafeInteger(metadata.dropped_event_count) || metadata.dropped_event_count < 0)) {
    diagnostic ??= 'Trace metadata does not match the trace file'
  }
  if (metadata && metadata.event_count !== events.length) diagnostic ??= 'Trace event count does not match Rust metadata'
  return {
    trace_version: 1,
    events,
    complete: complete && !diagnostic && !truncated,
    truncated,
    dropped_event_count: metadata?.dropped_event_count ?? 0,
    trace_bytes: bytes,
    diagnostic,
  }
}

export async function runTracedEngine(request, { signal, binaryPath, timeoutMs, maxTraceBytes = TRACE_LIMIT } = {}) {
  const traceDirectory = await mkdtemp(resolve(tmpdir(), 'rattlelab-trace-'))
  const traceFile = resolve(traceDirectory, 'execution.jsonl')
  try {
    const baseline = await runEngine(request, { signal, binaryPath, timeoutMs })
    const traced = await runEngine(request, { signal, binaryPath, timeoutMs, traceFile, traceLimitBytes: maxTraceBytes })
    if (!isDeepStrictEqual(baseline.result, traced.result)) {
      throw Object.assign(new Error('Traced and untraced Rust executions returned different results'), { code: 'trace_result_mismatch' })
    }
    const traceMetadata = parseDiagnostic(traced.stderr, 'rattlelab-trace-meta:')
    const trace = await readValidatedTrace(traceFile, traceMetadata)
    const traceMetrics = traced.metrics
    return {
      result: baseline.result,
      metrics: baseline.metrics && traceMetrics ? {
        ...baseline.metrics,
        uninstrumented_algorithm_duration_ns: baseline.metrics.algorithm_duration_ns,
        instrumented_algorithm_duration_ns: traceMetrics.algorithm_duration_ns,
        trace_collection_duration_ns: traceMetadata?.trace_collection_duration_ns ?? null,
      } : baseline.metrics,
      runtimeValidation: baseline.runtimeValidation,
      stderr: `${baseline.stderr}${traced.stderr}`,
      trace,
    }
  } finally {
    await rm(traceDirectory, { recursive: true, force: true })
  }
}

async function readJsonBody(request) {
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (Buffer.byteLength(body) > REQUEST_LIMIT) throw Object.assign(new Error('Request exceeds 2 MiB limit'), { statusCode: 413 })
  }
  return parseJsonPayload(body)
}

export function parseJsonPayload(body) {
  if (Buffer.byteLength(body) > REQUEST_LIMIT) throw Object.assign(new Error('Request exceeds 2 MiB limit'), { statusCode: 413 })
  try { return JSON.parse(body) } catch { throw Object.assign(new Error('Request body must be valid JSON'), { statusCode: 400 }) }
}

export function createServer({ engine = runTracedEngine } = {}) {
  return createHttpServer(async (request, response) => {
    response.setHeader('content-type', 'application/json; charset=utf-8')
    response.setHeader('cache-control', 'no-store')
    if (request.method === 'GET' && request.url === '/api/health') {
      response.writeHead(200).end(JSON.stringify({ status: 'local', engine: 'rust' }))
      return
    }
    if (request.method !== 'POST' || request.url !== '/api/run') {
      response.writeHead(404).end(JSON.stringify({ error: { code: 'not_found', message: 'Route not found' } }))
      return
    }
    const controller = new AbortController()
    response.on('close', () => {
      if (!response.writableEnded) controller.abort()
    })
    try {
      const input = await readJsonBody(request)
      const outcome = await executeRequest(input, { engine, signal: controller.signal })
      response.writeHead(outcome.statusCode).end(JSON.stringify(outcome.body))
    } catch (error) {
      const failure = error instanceof Error ? error : new Error('Unknown engine failure')
      const statusCode = failure.statusCode ?? (failure.code === 'invalid_request' ? 422 : 502)
      response.writeHead(statusCode).end(JSON.stringify({ error: { code: failure.code ?? 'engine_failed', message: failure.message, diagnostics: failure.stderr?.slice(0, STDERR_LIMIT) } }))
    }
  })
}

export async function executeRequest(input, { engine = runTracedEngine, signal } = {}) {
  const errors = validateRequestContract(input)
  if (errors.length) return { statusCode: 422, body: { error: { code: 'invalid_request', message: errors.join('; ') } } }
  try {
    return { statusCode: 200, body: await engine(input, { signal }) }
  } catch (error) {
    const failure = error instanceof Error ? error : new Error('Unknown engine failure')
    return { statusCode: failure.statusCode ?? 502, body: { error: { code: failure.code ?? 'engine_failed', message: failure.message, diagnostics: failure.stderr?.slice(0, STDERR_LIMIT) } } }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createServer()
  server.listen(4174, '127.0.0.1', () => process.stdout.write('RattleLab Rust adapter listening on http://127.0.0.1:4174\n'))
}
