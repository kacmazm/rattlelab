# RattleLab architecture

## Scope

The initial product is an offline, deterministic grid-pathfinding experiment. It will compare two implementations of the same unweighted four-neighbor BFS over the same requests. The Rust engine is the conventional reference. The Rattle engine is deferred until a compiler has been built and a supported verification workflow has passed a small proof feasibility experiment.

No frontend, API service, database, robot integration, or deployment is part of this foundation.

## Components and boundaries

```text
tests/fixtures/*.request.json
            |
            v
contracts/ (request/result JSON Schemas)
      |                         |
      v                         v
engines/rust/              engines/rattle/
      |                         |
      +------- same semantics --+
                  |
       runtime checks + tests
       formal specs + proof logs
                  |
        benchmarks/ -> results/
                  |
             apps/web/ (later)
```

The schemas are an interchange contract. They do not imply that the current Rattle standard library has a JSON parser; parser support and a thin adapter remain open implementation questions. The algorithm core should be benchmarked separately from JSON parsing and process startup, with end-to-end measurements reported separately if an adapter is later added.

## Shared behavior

- Algorithm: FIFO breadth-first search on an unweighted grid.
- Coordinates: zero-based `{row, col}`; width is the column count and height is the row count.
- Legal moves: one orthogonal cell; no diagonal or wraparound movement.
- Deterministic neighbor order: up, right, down, left. This makes equal-length route selection reproducible; optimality concerns path length, not which equally short path is selected.
- A successful path includes both endpoints. `moves` is the number of edges, so a start equal to destination has one path element and zero moves.
- A disconnected destination returns `unreachable`, with `path` and `moves` null.
- Invalid inputs are rejected before search and use a stable error code. Schema validation covers structure; engine validation covers coordinate/grid relationships.
- Dimensions are bounded to 1..256 in each direction (at most 65,536 cells).

## Evidence boundaries

JSON Schema checks data shape only. Runtime input checks protect array indexing. Example-based tests check selected cases. A formal specification states universal properties. The pinned Rattle/AnTT toolchain has now mechanically checked the Phase 03.1 coordinate crate's six `flat_index` obligations, with theorem actions retained in run 50815348646. This evidence does not cover BFS or general pathfinding properties; those proof artifacts do not exist yet.

## Future execution model

The Rust reference currently provides a command-line program that reads one request and emits one result. A future web UI can call a local adapter. The web layer must not be treated as part of the verified core. The Rattle JSON/serialization path remains unvalidated, so shared-schema adapter compatibility must be checked when Rattle work is approved.
