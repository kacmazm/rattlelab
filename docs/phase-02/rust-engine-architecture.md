# Phase 02 — Rust engine architecture

## Runtime flow

```text
stdin bytes
   -> serde request decode
   -> semantic request validation
   -> flat validated grid
   -> FIFO BFS and predecessor tracking
   -> path reconstruction
   -> independent runtime path validation
   -> result JSON on stdout; metrics/diagnostics on stderr
```

The crate is split into `coordinate`, `protocol`, `validation`, `grid`, `bfs`, `path`, `runtime_validation`, and `metrics`. `src/main.rs` contains only the CLI adapter. The Rust reference uses stable Rust and safe code; the engine source has no `unsafe` blocks.

## Representation and validation

Coordinates are unsigned, zero-based `(row, col)` values. The protocol accepts schema version 1 and dimensions from 1 through 256. Request validation checks the schema version, dimensions, endpoint bounds, obstacle bounds, duplicate obstacles, and blocked endpoints before BFS can index a cell.

The grid is row-major with one `Vec<bool>` for obstacles. Valid coordinates map to `row * width + col`; validation caps this at 65,536 cells. The obstacle bit vector also detects duplicate coordinates without a second hash table. `ValidatedInput` fields are crate-private so external callers cannot mutate the invariants after validation.

## BFS and path reconstruction

BFS stores flat cell indices in `VecDeque<usize>`. Neighbors are produced in the fixed order up, right, down, left, with a bounds check before any index arithmetic that could leave the grid. A cell is marked visited and assigned one parent when enqueued, so it enters the queue at most once. Start-equals-destination returns a singleton path with zero moves. Exhausting the queue returns `unreachable`.

Predecessor reconstruction walks toward the start and has a `cell_count + 1` iteration guard. A missing parent or a cycle becomes an internal error rather than an invalid success result. For `V = width * height` and at most four edges per cell, search time is `O(V + E)` and auxiliary memory is `O(V)`; validation is `O(V + obstacle_count)`.

## Independent runtime validator

`runtime_validation::validate_result` is separate from the BFS module. It reconstructs validated input from the request and checks result schema version, nonempty path, exact endpoints, bounds for every path coordinate, obstacle avoidance, Manhattan adjacency of each pair, and `moves == path.len() - 1`.

The validator shares the request validator and grid representation, but does not read BFS visited or parent arrays. It does not prove that a path is shortest or that an `unreachable` result is correct. Those are exercised with fixtures and an independent test-only Dijkstra implementation; neither test method is a formal proof.

## JSON and CLI behavior

The request/result structs mirror `contracts/pathfinding-request.schema.json` and `pathfinding-result.schema.json`:

- A found result contains both endpoints and edge-count `moves`.
- An unreachable result has `path: null` and `moves: null`.
- Invalid requests return `status: "invalid_input"` and a stable `error_code`, write a diagnostic to stderr, and exit with status 2.
- Successful requests write exactly one result JSON object to stdout and a prefixed JSON metrics record to stderr.
- Malformed JSON maps to `malformed_request`. I/O or internal invariant failures are diagnostics on stderr with a nonzero process exit.

Algorithm timing starts inside `shortest_path` and includes search allocation/traversal/reconstruction. JSON parsing, request validation, runtime result validation, and serialization are outside that timer. `visited_cell_count` counts unique discovered cells, `path_length` is edge count (null if unreachable), and `max_queue_size` is the largest observed queue length.

The JSON schemas are not loaded dynamically at runtime. Serde enforces typed structure and the engine enforces semantic constraints; exact cross-validation against the schema files remains a future integration check. The Rattle JSON adapter is also still unresolved.
