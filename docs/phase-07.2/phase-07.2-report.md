# Phase 07.2 report — real execution trace and playback

## Delivered

- Added a separately versioned trace schema while preserving request/result protocol v1.
- Added opt-in JSONL tracing in the actual Rust BFS implementation. The default CLI path remains untraced and keeps its existing stdout result contract.
- Extended the localhost Node adapter with a bounded temporary-file transport, trace schema and sequence validation, truncation reporting, result equivalence check, request cancellation, and cleanup.
- Added post-execution playback controls, event timeline and descriptions, current-cell/neighbor highlighting, queue/parent/current-operation inspectors, and separate uninstrumented, instrumented, collection, and playback timing labels.
- Added explicit text that recorded events play after the process exits; playback is not live streaming.
- Rust source was rebuilt with the isolated Phase 02 toolchain; the old binary was replaced.

## Build provenance

The isolated toolchain was found at `/private/tmp/rattlelab-rustup-phase02` and `/private/tmp/rattlelab-cargo-phase02`; no global PATH or toolchain settings were changed.

- `rustc 1.100.1 (20ddd0171 2026-11-25)`
- `cargo 1.100.1 (3acc79c0c 2026-11-05)`
- `rustup 1.29.4 (373310ae7 2026-12-15)`
- Release binary SHA-256: `f580c86ee6d4454d27005ba521e2b84b2941b9a3cfbc6743c879a04385dd50d6`
- Source digest: `15bceb4345ec1bbc4cd2f4372a9980fa2965793a7b9e5937363b28a54e4ba180`; this is the SHA-256 of a sorted manifest containing SHA-256 entries for all `engines/rust/src/*.rs` files.
- Trace schema SHA-256: `79c6ac131039bd4906d9891eba19865a14ff5ad54f63a1db08303c5f66d4a602`

The checkout has no usable Git revision metadata, so the reproducible source digest is reported in place of a source commit. The digest covers Rust source files, not every workspace file.

## Validation performed

Rust commands, run with the isolated toolchain environment:

- `cargo fmt --manifest-path engines/rust/Cargo.toml --check` — passed.
- `cargo clippy --manifest-path engines/rust/Cargo.toml --all-targets -- -D warnings` — passed.
- `cargo test --manifest-path engines/rust/Cargo.toml` — passed, 20 tests (5 unit, 15 integration across CLI, fixtures, properties, runtime validation and trace suites).
- `cargo build --manifest-path engines/rust/Cargo.toml --release` — passed.

Frontend and adapter commands, run from `apps/web`:

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run test` — passed, 9 frontend tests.
- `npm run test:engine` — passed, 9 Node integration tests; six fixtures were executed in untraced and traced mode through the actual release binary.
- `npm run build` — passed (`vite v8.4.4`; 2,263 modules transformed).

Node adapter integration coverage includes all six deterministic fixtures with actual Rust runs, trace/result equivalence, sequential events, maximum 256×256 valid input, a 4 KiB trace cap, malformed trace handling, oversized request rejection, invalid input, start failure, process failure, timeout, malformed response, and output cap.

## Browser check

Chrome at `http://127.0.0.1:5173` reached the local Vite app and `/api/run` reached the localhost Rust adapter at `127.0.0.1:4174`. On `obstacle-detour`, the rebuilt binary produced a found path of 6 moves, 22 visited cells, maximum queue 5, and 219 trace events. Chrome displayed 219/219 playback progress, stepping advanced from event 0 to 1, playback advanced cells/queue, and Reset cleared runtime metrics and returned to the fixture preview. The neighbor and queue inspector updated from trace events. I switched to the `unreachable` fixture and confirmed both grids changed and the Rust engine returned `unreachable` with a 61-event trace. A screenshot was inspected during the browser session but was not saved as a repository artifact.

## Remote Rattle status

Read-only `gh run view 50604173564 --repo kacmazm/rattle-bootstrap` reported `in_progress`, no conclusion, URL `https://github.com/kacmazm/rattle-bootstrap/actions/runs/50604173564`, and `updatedAt: 2026-12-20T08:52:18Z`. No workflow action was taken. Rattle remains unavailable; no compiler or formal verification success is claimed.

## Limitations

- Trace is recorded to completion and then replayed, not streamed live.
- Tracing adds measurable overhead; trace-enabled timing is not benchmark-equivalent.
- Adapter JSON Schema support is a minimal in-repository validator for the schemas used here, not a general JSON Schema implementation.
- Browser trace is capped at 16 MiB/150,000 events; visualization can omit further events and explicitly labels truncation.
- Interactive runtime evidence is not a mathematical proof.
- Error handling and cancellation are covered in frontend and Node tests; manual browser testing covered successful execution, playback, inspectors, reset, and the unreachable fixture.

## Startup

See [apps/web/README.md](../../apps/web/README.md) for two-terminal development commands, including the isolated Cargo environment for rebuilding the current Rust source.
