# Phase 02 — Rust testing report

## Environment

- Host target: `x86_64-apple-darwin`.
- Rust: `rustc 1.100.1 (20ddd0171 2026-11-25)`.
- Cargo: `cargo 1.100.1 (3acc79c0c 2026-11-05)`.
- The official stable toolchain, rustfmt, and Clippy were installed under `/private/tmp/rattlelab-rustup-phase02` and `/private/tmp/rattlelab-cargo-phase02`; global shell configuration was not changed.
- Dependencies are locked in `engines/rust/Cargo.lock` (including serde 1.0.230, serde_json 1.0.157, and proptest 1.11.0).

Commands below ran from `engines/rust` with the isolated Cargo and Rustup directories on the command environment.

## Quality commands

| Command | Result |
| --- | --- |
| `cargo fmt --check` | Passed; no output. |
| `cargo clippy --all-targets -- -D warnings` | Passed; no warnings. |
| `cargo test` | Passed: 16 tests, 0 failed; 128 generated proptest cases also completed. |
| `cargo build --release` | Passed; optimized release binary built. |

Test target counts from the final `cargo test` run:

| Target | Passed |
| --- | ---: |
| Library unit tests | 5 |
| CLI integration tests | 3 |
| Phase 01 fixture/protocol tests | 3 |
| Property-based test function | 1 (128 fixed-seed generated grids) |
| Runtime-validator integration tests | 4 |
| Total | 16 |

The fixture integration test executed all six Phase 01 request/expected-result pairs. The maximum-size test searched a 256×256 open grid from one corner to the opposite corner and checked the 510-move shortest route. The property test compared BFS lengths/status against a separate O(V²) Dijkstra reference for 128 generated grids up to 6×6.

## Representative real CLI execution

Command, from `engines/rust`:

```sh
cargo run --quiet --release < ../../tests/fixtures/obstacle-detour.request.json
```

Observed release-binary result from one execution:

```text
exit_code=0
stdout:
{"status":"found","schema_version":1,"path":[{"row":2,"col":0},{"row":1,"col":0},{"row":1,"col":1},{"row":1,"col":2},{"row":1,"col":3},{"row":1,"col":4},{"row":2,"col":4}],"moves":6}
stderr:
rattlelab-metrics:{"visited_cell_count":22,"path_length":6,"algorithm_duration_ns":1967,"max_queue_size":5}
```

`algorithm_duration_ns: 2245` is one local observation, not a benchmark result or a cross-language comparison. Timing varies between runs and this Mac run is not comparable to a future Linux Rattle run.

## Coverage and limits

Tests cover empty/oversized dimensions, out-of-bounds endpoints/obstacles, blocked endpoints, duplicate obstacles, boundary starts, obstacle detours, unreachable destinations, equal endpoints, neighbor order, maximum dimensions, CLI error/output separation, path property validation, and shortest-path lengths against Dijkstra.

These are runtime checks and finite tests only. They do not prove shortest-path optimality, universal termination, or the correctness of every input case. The Rust engine does not contain mathematical contracts or mechanically checked proofs. The JSON types and runtime validation mirror the shared schemas, but no external JSON Schema validator is wired into the test suite.
