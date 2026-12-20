# Rust reference pathfinding engine

This crate implements a safe, deterministic four-neighbor BFS for the shared RattleLab JSON contract. It has no `unsafe` blocks. Runtime path validation is a separate module from search; it is a defensive check, not formal verification.

## Build and use

From this directory:

```sh
cargo run --release < ../../tests/fixtures/obstacle-detour.request.json
```

The program writes one result JSON object to stdout. Algorithm metrics and input diagnostics go to stderr. Invalid requests produce the contract's `invalid_input` result and exit with status 2.

Run the complete Rust quality checks from this directory:

```sh
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo build --release
```

## Module layout

- `coordinate` — typed row/column coordinates.
- `grid` — bounded, flat obstacle representation.
- `validation` — request validation and construction of a safe grid.
- `bfs` — FIFO search, visited and predecessor arrays, and timing boundary.
- `path` — predecessor-chain reconstruction.
- `runtime_validation` — independent result/path consistency checks.
- `metrics` — discovered cells, edge count, algorithm duration, and max queue length.
- `protocol` — serde request/result types matching `../../contracts/`.
- `main` — stdin/stdout/stderr CLI adapter.

This is a conventional Rust reference implementation. No formal-verification claim is made for it.
