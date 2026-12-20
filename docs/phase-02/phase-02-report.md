# Phase 02 — Rust reference pathfinding engine report

## Delivered

- Stable Rust Cargo package and lockfile under `engines/rust/`.
- Modular safe BFS engine with a flat bounded grid, explicit edge checks, `VecDeque`, visited marking, predecessor reconstruction, unreachable handling, and equal-endpoint handling.
- Serde JSON stdin/stdout CLI; structured invalid-input responses and diagnostics on stderr.
- A separate runtime path validator for bounds, obstacles, adjacency, endpoints, schema version, and reported move count.
- Metrics for discovered cells, edge count, algorithm duration, and maximum queue size. The duration excludes parsing, request validation, runtime result validation, and serialization.
- All six Phase 01 fixture pairs, unit and CLI tests, validator tests, and a fixed-seed property test against an independent Dijkstra reference.
- Architecture and test reports with real command results.

## Verification results

Final commands all passed: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`, and `cargo build --release`. The test suite reported 16 passing tests (including six fixture cases) and 128 generated property cases. See [testing report](testing-report.md) for target counts and one actual CLI result.

This is a well-tested conventional Rust baseline, not a formally verified implementation. The independent path validator is runtime defense and does not establish shortest-path optimality or unreachability.

## Decisions and limitations

- Stable Rust 1.100.1 on `x86_64-apple-darwin`; serde/serde_json for protocol; proptest only for dev tests.
- The CLI's JSON object is the shared result. Metrics are a prefixed JSON diagnostic on stderr so the protocol stays compatible.
- The schemas are represented by serde types and semantic checks. A third-party JSON Schema validator is not included.
- No frontend, Rattle engine, proof, benchmark harness, or cross-language performance conclusion was added.
- The Rattle compiler bootstrap was not changed or restarted. At the last read-only status check, run `50604173564` had passed preflight, swap setup, and source fetch and was still in the bootstrap step; its success remains unconfirmed.

Phase 02 is complete. Stop here and wait for approval before starting Rattle or frontend implementation.
