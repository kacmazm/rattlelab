# Phase 03 — Rattle BFS engine implementation plan

## Scope and evidence base

This is a plan only. It is based on the pristine upstream checkout at commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`, especially `rattle/docs/GUIDE.md`, `rattle/docs/REFERENCE.md`, `rattle/library/std/src/collections.rt`, `rattle/library/std/src/collections/vec_deque.rt`, `rattle/library/std/src/io/input.rt`, `rattle/bazel/rules.bzl`, `rattle/bazel/proofs.bzl`, and the `tests/programs/cat` example. No application code has been added to upstream.

The guide describes Rattle as Rust-like, not Rust-compatible by assumption. Source files use `.rt`; contracts refer to AnTT propositions; proof terms live in separate `.antt` files. A normal verified Bazel build checks the crate's contracts, theorem and typing steps and fails on open proof goals. An unproved build skips these guarantees and is not acceptable evidence for this project.

## Language and library findings

- **Data/memory:** The pinned standard library publicly exports `std::collections::VecDeque`. Its implementation documents a mathematical list model and contracts for `push_back` and `pop_front`. `Vec` and `Option` are also present in the upstream library. Dynamic collections allocate; their exact methods and proof obligations must be used as implemented upstream, not inferred from Rust documentation.
- **Ownership:** The guide describes single ownership and shared or exclusive borrows. Rattle has linear types by default, with `Drop`/`Copy` altering how values may be discarded or duplicated. This is not a license to copy Rust source mechanically.
- **Arithmetic and indexing:** Plain Rattle arithmetic and indexing create proof goals for overflow and bounds; they are not general runtime checked operations. The guide explicitly warns that a `requires` clause is not runtime validation. The input must therefore be validated at a runtime boundary before creating/searching the grid, and array/vector access needs both valid guards and checked proof obligations.
- **Termination:** `#[total]` promises termination (apart from thread starvation) and no panic; loops need invariants and a decreasing measure in AnTT. Runtime IO may block and is partial/unconfined, so keep IO outside the pure total BFS core.
- **JSON:** The inspected standard library sources expose strings and stdin operations but the pinned upstream tree search did not identify a JSON parser or serde-compatible JSON package. JSON parsing/serialization is therefore **not established**. Do not assume `serde` or Rust JSON APIs work in Rattle. Resolve the boundary before implementing the executable protocol: either find and validate a compatible upstream/approved parser, or keep a small, separately tested host adapter that translates the shared JSON schema to a deliberately specified engine wire representation. Any such adapter must not calculate paths or masquerade as the Rattle engine. JSON parsing/serialization time must remain outside the algorithm timing metric.

## Proposed module layout

Use a new local `engines/rattle/` Bazel crate, separate from `research/upstream/`:

```text
engines/rattle/
├── BUILD.bazel
├── src/
│   ├── lib.rt             # pure typed API and result types
│   ├── coordinate.rt      # bounded row/column values
│   ├── grid.rt            # dimensions, blocked cells, safe indexing/neighbors
│   ├── bfs.rt             # queue, discovered state, predecessor search
│   └── path.rt            # bounded predecessor reconstruction
├── specs/
│   └── Lib.antt           # graph, path, distance and result propositions
├── proofs/
│   ├── Lib.antt           # function proof terms
│   └── Invariants.antt    # loop invariants and termination measures
└── protocol/              # added only after JSON boundary decision
```

This is a proposed decomposition, not a claim that all declarations or imports compile unchanged. Mirror the shape of upstream crate examples and `rattle/BUILD.bazel` conventions after checking their exact rule attributes. Keep build files, source, specifications and proofs distinct as the upstream guide recommends.

## Algorithm and representation plan

1. Validate dimensions `1..=256`, endpoint bounds, obstacle bounds, duplicate obstacles and unblocked endpoints at the runtime input boundary. Keep these checks explicit even when a separate proof contract has matching `requires` clauses.
2. Represent a coordinate as a small named row/column record. Store occupancy in a flat `Vec<bool>` or another concrete structure only after checking its exact upstream API. A flattened `usize` index is compatible with the Rust reference representation, but the proof must establish `row < height`, `col < width`, and safe `row * width + col` arithmetic before indexing. Avoid deriving safety solely from a caller precondition.
3. Use `VecDeque<usize>` as the FIFO queue; upstream has this type and verified collection contracts. Mark a cell visited when enqueuing it, ensuring it enters the queue at most once. Keep a separate visited vector and parent vector initially to make invariants legible; optimize only after a measured need.
4. Generate candidates deterministically in **up, right, down, left** order, checking the relevant row/column bound before subtracting or adding. Skip out-of-bounds candidates, obstacles and visited cells. Assign the parent before enqueueing a newly discovered cell.
5. On equal start and goal, return `[start]` and zero moves without needing queue expansion. For a reachable goal, reconstruct parents with a bound tied to the validated finite cell count; prove that each parent is a legal discovered predecessor and reconstruction reaches start. On queue exhaustion, return `unreachable` only after proving that every reachable walkable neighbor was considered.
6. Keep the Rattle pure core typed (validated request in, typed result out). Add process input/output only in an outer entrypoint/adaptor after the JSON feasibility decision.

## Contract and proof work order for Phase 04

Separate claims and evidence labels in source and UI. Runtime validation catches malformed external data; fixtures and differential tests provide finite evidence; AnTT specifications state general mathematical claims; only a successful mechanically checked build establishes that the encoded proof terms satisfy those specifications under their assumptions.

Proposed proof milestones:

1. Coordinate bounds and flat-index safety, including edge-neighbor construction.
2. Queue/discovery invariants: all queued cells are valid, walkable, visited exactly once, and parent links point to earlier discovered legal neighbors.
3. Path reconstruction: termination, correct endpoints, obstacle avoidance, adjacency and path length/move-count consistency.
4. Search termination and unreachable completeness: finite bounded cells and at-most-once discovery imply queue exhaustion; prove exhaustion represents no reachable undiscovered goal.
5. Shortest path: establish BFS layer order and that first discovery gives minimum graph distance; derive the returned route's minimality.

Shortest-path optimality and complete unreachable correctness are the highest proof risks. They require the right AnTT model/lemmas and a tractable invariant; passing tests does not resolve them. A contract without a checked proof, a `requires` assumption, `#[total]` alone, or a successful smoke build is not a project proof of these properties.

## Protocol, compilation and execution

The shared external contracts remain `contracts/pathfinding-request.schema.json` and `contracts/pathfinding-result.schema.json`: schema version 1, zero-based coordinates, max 256 by 256, four-way movement, `found` with endpoint-inclusive path and edge-count `moves`, or `unreachable` with null path/moves. Preserve the existing error codes for invalid input.

Rattle stdin/stdout facilities exist upstream (`std::io::stdin`, `Read`, `read_to_string`); that does not supply JSON parsing. Before a Rattle executable can serve the current Node adapter, prove the chosen protocol boundary end-to-end with real compiler execution on the Linux runner. Keep compiler diagnostics on stderr, result JSON alone on stdout, enforce input/output bounds, and leave pathfinding only in Rattle. If a host adapter is selected, specify its wire format, reject malformed/oversized values, and differential-test the conversion independently.

Build from the local crate against the pristine pinned upstream via the validated compiler reuse setup and Bazel 9.3.1. Start with the smallest pure function/checked example, then the grid helper, then BFS. Do not invoke `bootstrap.sh`; install the verified compiler at the upstream path in a fresh Linux x86-64 workspace. Capture the pinned commit, Bazel version, compiler hash, commands, exit statuses and proof action records for each accepted milestone. Never treat an unproved/dev-only build as the result.

## Fixtures and differential testing

Run all six shared request/expected pairs from `tests/fixtures/` against both engines: `straight-line`, `boundary-start`, `obstacle-detour`, `unreachable`, `equal-endpoints`, and `depth-first-counterexample`. Compare schema/status, endpoint-inclusive path validity and shortest distance. If deterministic neighbor order selects one of several equal shortest paths, compare exact paths too; otherwise compare semantic validity and distance, while separately testing the chosen deterministic order. Add malformed request tests for dimensions, bounds, blocked endpoints and duplicate obstacles. Do not use the Rust engine itself as the only oracle; retain an independent small-grid reference/search check.

## Benchmark and trace boundary

First establish correctness and proof behavior. Then measure compilation/proof steps separately from runtime. Compare both engines on identical requests and identical Linux runner/CPU conditions; report compiler and adapter overhead separately from core search duration. Do not claim Rattle is faster from an emulated/macOS run or from build totals that include proof checking.

Tracing and visualization are presentation/diagnostic concerns. If later added, ensure instrumentation does not alter queue semantics or proof claims; benchmark trace-off and trace-on separately. The first verified BFS need not expose an animated internal trace.

## Risks, uncertainties and gates

- The coordinate crate and its `flat_index` obligations are now compiler-validated on the pinned toolchain (run 50815348646). BFS implementation, its data structures and pathfinding proof effort remain unvalidated.
- JSON parser availability is unresolved; no serde/JSON library has been identified in the pinned upstream source.
- The upstream guide says some safe operations still require hand-written proofs. Avoid raw pointers and allocator internals; prefer the existing standard library collection implementations.
- `usize` may be 32-bit unless target attributes constrain it. Keep the proof target explicit or prove the 256×256 bound on supported targets.
- Allocation failure/heap limits and OS process IO affect the executable boundary and are separate from the total pure algorithm.
- The bootstrapped compiler is not itself verified; SHA-256 proves identity/integrity relative to recorded bytes, not correctness.
- The original GitHub compiler artifact expires 2026-12-27; use the local archive and make an encrypted offline backup before then. No binary publication is authorized.

**Phase 03.1 coordinate foundation is complete.** Phase 03.2 BFS remains unstarted. Continue with review and implementation of the BFS crate using the checked coordinate foundation; retain separate proof and runtime evidence, then proceed to protocol integration.
