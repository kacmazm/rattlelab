import assert from 'node:assert/strict'
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { executeRequest, parseJsonPayload, runEngine, runTracedEngine, validateRequestContract } from './engine-service.mjs'

const webDir = resolve(fileURLToPath(new URL('..', import.meta.url)))
const rootDir = resolve(webDir, '../..')
const fixtureDir = resolve(rootDir, 'tests/fixtures')
const binaryPath = resolve(rootDir, 'engines/rust/target/release/rattlelab-rust')
const workspace = await mkdtemp(join(tmpdir(), 'rattlelab-engine-tests-'))
const fixtureIds = ['boundary-start', 'depth-first-counterexample', 'equal-endpoints', 'obstacle-detour', 'straight-line', 'unreachable']
after(async () => rm(workspace, { recursive: true, force: true }))

test('executes all six deterministic fixtures through the Rust release binary', async () => {
  for (const id of fixtureIds) {
    const request = JSON.parse(await readFile(join(fixtureDir, `${id}.request.json`), 'utf8'))
    const expected = JSON.parse(await readFile(join(fixtureDir, `${id}.expected.json`), 'utf8'))
    const execution = await runEngine(request)
    assert.equal(execution.result.status, expected.status, id)
    if (expected.status === 'found') {
      assert.equal(execution.result.moves, expected.moves, id)
      assert.deepEqual(execution.result.path, expected.path, id)
      assert.ok(execution.metrics.visited_cell_count > 0, id)
      assert.ok(execution.metrics.max_queue_size > 0, id)
      assert.ok(execution.metrics.algorithm_duration_ns >= 0, id)
      assert.deepEqual(execution.runtimeValidation?.status, 'passed', id)
    } else {
      assert.equal(execution.metrics.path_length, null, id)
      assert.equal(execution.runtimeValidation, null, id)
    }
  }
})

test('records schema-validated, sequential traces for all six fixtures without changing results', async () => {
  for (const id of fixtureIds) {
    const request = JSON.parse(await readFile(join(fixtureDir, `${id}.request.json`), 'utf8'))
    const plain = await runEngine(request)
    const traced = await runTracedEngine(request)
    assert.deepEqual(traced.result, plain.result, id)
    assert.ok(traced.trace.events.length > 0, id)
    assert.equal(traced.trace.complete, true, id)
    assert.equal(traced.trace.truncated, false, id)
    assert.equal(traced.trace.events.at(-1).event.type, 'search_completed', id)
    traced.trace.events.forEach((event, sequence) => assert.equal(event.sequence, sequence, id))
    assert.ok(traced.metrics.uninstrumented_algorithm_duration_ns >= 0, id)
    assert.ok(traced.metrics.instrumented_algorithm_duration_ns >= 0, id)
  }
})

test('executes a custom maze request through the Rust engine with real metrics and trace', async () => {
  const request = {
    schema_version: 1,
    width: 7,
    height: 5,
    start: { row: 2, col: 0 },
    destination: { row: 2, col: 6 },
    obstacles: [{ row: 2, col: 1 }, { row: 2, col: 2 }, { row: 2, col: 3 }, { row: 2, col: 4 }, { row: 2, col: 5 }],
  }
  const execution = await runTracedEngine(request)
  assert.equal(execution.result.status, 'found')
  assert.equal(execution.result.moves, 8)
  assert.ok(execution.metrics.visited_cell_count > 0)
  assert.ok(execution.metrics.max_queue_size > 0)
  assert.deepEqual(execution.runtimeValidation?.status, 'passed')
  assert.equal(execution.trace.complete, true)
  assert.ok(execution.trace.events.some((event) => event.event.type === 'path_step'))
})

test('executes an unreachable custom maze without inventing a path', async () => {
  const request = {
    schema_version: 1,
    width: 5,
    height: 3,
    start: { row: 1, col: 0 },
    destination: { row: 1, col: 4 },
    obstacles: [{ row: 0, col: 2 }, { row: 1, col: 2 }, { row: 2, col: 2 }],
  }
  const execution = await runTracedEngine(request)
  assert.deepEqual(execution.result, { schema_version: 1, status: 'unreachable', path: null, moves: null })
  assert.equal(execution.runtimeValidation, null)
  assert.equal(execution.trace.events.at(-1)?.event.type, 'search_completed')
})

test('accepts the maximum 256 by 256 request within the body limit and bounds its trace', async () => {
  const obstacles = []
  for (let row = 0; row < 256; row += 1) {
    for (let col = 0; col < 256; col += 1) {
      if ((row !== 0 || col !== 0) && (row !== 255 || col !== 255)) obstacles.push({ row, col })
    }
  }
  const request = { schema_version: 1, width: 256, height: 256, start: { row: 0, col: 0 }, destination: { row: 255, col: 255 }, obstacles }
  const body = JSON.stringify(request)
  assert.ok(Buffer.byteLength(body) < 2 * 1024 * 1024)
  assert.deepEqual(parseJsonPayload(body), request)
  assert.deepEqual(validateRequestContract(request), [])
  const execution = await runTracedEngine({ ...request, obstacles: [] }, { maxTraceBytes: 4096 })
  assert.equal(execution.result.status, 'found')
  assert.equal(execution.trace.trace_bytes <= 4096, true)
  assert.equal(execution.trace.truncated, true)
  assert.equal(execution.trace.complete, false)
  assert.equal(execution.trace.events.at(-1).event.type, 'search_completed')
})

test('returns malformed or incomplete trace data as explicitly incomplete playback', async () => {
  const request = { schema_version: 1, width: 1, height: 1, start: { row: 0, col: 0 }, destination: { row: 0, col: 0 }, obstacles: [] }
  const binary = join(workspace, 'bad-trace.mjs')
  const result = { schema_version: 1, status: 'found', path: [{ row: 0, col: 0 }], moves: 0 }
  const metrics = { visited_cell_count: 1, path_length: 0, algorithm_duration_ns: 10, max_queue_size: 1 }
  const script = `import fs from 'node:fs'; const trace=process.argv[2] === '--trace-jsonl' ? process.argv[3] : null; if(trace) fs.writeFileSync(trace, '{"trace_version":1,"sequence":1,"event":{"type":"search_started","data":{}}}\\n'); console.log(${JSON.stringify(JSON.stringify(result))}); console.error('rattlelab-metrics:' + ${JSON.stringify(JSON.stringify(metrics))}); if(trace) console.error('rattlelab-trace-meta:' + JSON.stringify({trace_version:1,bytes_written:fs.statSync(trace).size,event_count:1,truncated:false,dropped_event_count:0,trace_collection_duration_ns:0}));`
  await writeFile(binary, `#!${process.execPath}\n${script}\n`)
  await chmod(binary, 0o755)
  const execution = await runTracedEngine(request, { binaryPath: binary })
  assert.equal(execution.trace.complete, false)
  assert.equal(execution.trace.truncated, true)
  assert.match(execution.trace.diagnostic ?? '', /schema/)
})

test('validates input against the shared JSON request contract', async () => {
  assert.deepEqual(validateRequestContract({ schema_version: 1, width: 0 }), [
    '$.height: is required', '$.start: is required', '$.destination: is required', '$.obstacles: is required', '$.width: is below minimum 1',
  ])
  const request = JSON.parse(await readFile(join(fixtureDir, 'straight-line.request.json'), 'utf8'))
  assert.deepEqual(validateRequestContract(request), [])
  const outcome = await executeRequest({ schema_version: 1, width: 0 })
  assert.equal(outcome.statusCode, 422)
  assert.equal(outcome.body.error.code, 'invalid_request')
})

test('rejects malformed and oversized JSON request bodies', () => {
  assert.throws(() => parseJsonPayload('{'), { statusCode: 400 })
  assert.throws(() => parseJsonPayload(' '.repeat(2 * 1024 * 1024 + 1)), { statusCode: 413 })
})

test('returns the engine structured invalid-input result for out-of-bounds endpoints', async () => {
  const request = { schema_version: 1, width: 2, height: 2, start: { row: 3, col: 0 }, destination: { row: 1, col: 1 }, obstacles: [] }
  const execution = await runEngine(request)
  assert.deepEqual(execution.result, { schema_version: 1, status: 'invalid_input', error_code: 'coordinate_out_of_bounds' })
})

test('maps process failures, timeouts, malformed JSON, and invalid result shapes', async () => {
  async function executable(name, source) {
    const path = join(workspace, name)
    await writeFile(path, `#!${process.execPath}\n${source}\n`)
    await chmod(path, 0o755)
    return path
  }
  const request = { schema_version: 1, width: 1, height: 1, start: { row: 0, col: 0 }, destination: { row: 0, col: 0 }, obstacles: [] }
  const fail = await executable('fail.mjs', 'process.exit(9)')
  await assert.rejects(runEngine(request, { binaryPath: fail }), { code: 'engine_failed' })
  const slow = await executable('slow.mjs', 'setTimeout(() => process.exit(0), 1000)')
  await assert.rejects(runEngine(request, { binaryPath: slow, timeoutMs: 30 }), { code: 'engine_timeout' })
  const controller = new AbortController()
  const pending = runEngine(request, { binaryPath: slow, signal: controller.signal })
  setTimeout(() => controller.abort(), 30)
  await assert.rejects(pending, { code: 'cancelled' })
  const malformed = await executable('malformed.mjs', 'process.stdout.write("not json")')
  await assert.rejects(runEngine(request, { binaryPath: malformed }), { code: 'invalid_engine_response' })
  const wrongShape = await executable('wrong-shape.mjs', 'process.stdout.write(JSON.stringify({status:"found",schema_version:1,path:[],moves:0}))')
  await assert.rejects(runEngine(request, { binaryPath: wrongShape }), { code: 'invalid_engine_response' })
  const tooLarge = await executable('too-large.mjs', 'process.stdout.write(Buffer.alloc(5_100_000))')
  await assert.rejects(runEngine(request, { binaryPath: tooLarge }), { code: 'output_limit' })
  const outcome = await executeRequest(request, { engine: async () => { throw Object.assign(new Error('simulated process failure'), { code: 'engine_failed' }) } })
  assert.equal(outcome.statusCode, 502)
  assert.equal(outcome.body.error.code, 'engine_failed')
})

test('returns a structured unavailable-engine error when the executable cannot start', async () => {
  const request = { schema_version: 1, width: 1, height: 1, start: { row: 0, col: 0 }, destination: { row: 0, col: 0 }, obstacles: [] }
  await assert.rejects(runEngine(request, { binaryPath: join(workspace, 'missing') }), { code: 'engine_start_failed' })
})
