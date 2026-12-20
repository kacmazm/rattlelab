# Phase 07.1 — Real Rust Engine Integration

## Implementation

- `apps/web/server/engine-service.mjs` is a dependency-free Node HTTP adapter. It binds to `127.0.0.1:4174`, validates requests and results against the existing JSON Schema files, and invokes the Rust executable with `spawn(binary, [], { shell: false })` using JSON stdin/stdout. Vite proxies `/api` to the adapter.
- The adapter caps request bodies at 64 KiB, Rust stdout at 1 MiB, stderr at 64 KiB, and each process at 10 seconds. It preserves structured Rust `invalid_input` results and maps startup, process, malformed output, schema, timeout, and output-limit failures to structured API errors.
- Algorithm metrics are parsed from the real `rattlelab-metrics:` stderr record. Diagnostics stay separate from the result JSON. A found result is marked as passing the Rust runtime checks because the Phase 02 CLI calls its independent `validate_result` and exits successfully only after that validation succeeds. The displayed checks are limited to bounds, obstacle avoidance, adjacent moves, path continuity, endpoints, and move-count consistency.
- Unreachable outcomes do not claim that unreachable handling or termination is generally correct. No interactive run claims shortest-path optimality; that property remains separate historical test evidence. None of these runtime checks are formal proofs.
- The Rust map changes to actual path output and actual metrics after execution. Before execution, the expected path remains labeled as a fixture expectation. Rattle remains pending. Reset clears the run and selection; a fixture change prevents an older asynchronous response from replacing the new fixture view.

## Actual local run

The compiled macOS x86-64 release binary executed the `obstacle-detour` fixture through `Run Rust` in Chrome using the Vite `/api` proxy:

```text
status: found
moves: 6
path: (2,0) → (1,0) → (1,1) → (1,2) → (1,3) → (1,4) → (2,4)
visited_cell_count: 22
max_queue_size: 5
algorithm_duration_ns: 2258  # observed in the local proxy smoke request; timings vary per run
runtime validator: passed for the six checks listed above
```

The UI was visually confirmed to display the execution route, `6 moves`, discovered count `22`, queue maximum `5`, a measured duration, and five displayed runtime properties as passed. The sixth check (move-count consistency) is retained in the execution log. Endpoint symbols render above the route line.

The Node integration suite also ran all six deterministic fixture pairs through the real release binary, including the unreachable barrier and equal endpoints.

## Quality checks and limitations

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run test` — passed (8 frontend tests, including pending, error, actual-result rendering, and reset states).
- `npm run test:engine` — passed (6 Node tests; six real fixtures plus contract validation, malformed/oversized request bodies, structured invalid input, timeout, process failure, malformed/oversized output, invalid response, and missing binary).
- `npm run build` — passed (Vite 8.4.4).
- Rust `cargo fmt`, `cargo test`, and `cargo build --release` could not run because `cargo` is not installed or on PATH in this Mac environment. The existing macOS x86-64 release binary was present, executed, and used for the integration tests. Thus this phase did not rebuild the binary from the current source.
- The local HTTP listeners were started with approval and bind only to loopback. `GET /api/health` and a real `POST /api/run` through Vite were verified.
- No remote backend, browser-side BFS, Rattle execution, proof claims, published results, or deployment were added.

## Rattle bootstrap status

Read-only `gh run view` check at `2026-12-20 10:51 UTC` reported run `50604173564` as `in_progress`; its last update was `2026-12-20T08:52:18Z`. No workflow was modified, cancelled, retried, or triggered.

## Phase 07.2 trace proposal

Keep request/result v1 unchanged. Add an opt-in trace channel on child-process file descriptor 3 (`--trace-fd 3`); default stdout remains one result JSON object and stderr retains metrics/diagnostics. Define a separately versioned JSONL trace contract with monotonically increasing `sequence` and typed events:

1. `dequeued { cell, queue_size }`
2. `neighbor_evaluated { from, candidate, decision, reason }`, where candidate row/column are signed so boundary rejections can be represented; reason is `out_of_bounds`, `obstacle`, `already_visited`, or `accepted`
3. `discovered { cell }` when first accepted
4. `parent_assigned { cell, parent }` after the parent array write
5. `enqueued { cell, queue_size }` after FIFO insertion
6. `path_reconstruction_started { destination }`
7. `path_step { index, cell }` in reconstructed route order
8. `search_completed { status, metrics_summary }`

Events should follow the current up/right/down/left neighbor order. The adapter should stream and cap trace bytes rather than buffer an entire 256×256 search; the UI can consume the optional stream in Phase 07.2. Trace events are execution telemetry, not proof evidence. Add the trace schema as a separate contract instead of changing the existing request/result schemas.
