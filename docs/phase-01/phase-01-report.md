# Phase 01 — Project Foundation report

## Completed

- Inspected both upstream Rattle BFS maze examples at pinned commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`.
- Defined an explicit input/output JSON contract shared by future Rust and Rattle adapters.
- Added deterministic request/result fixtures for direct routing, boundary starts, obstacle detours, unreachable destinations, equal endpoints, and a depth-first optimality counterexample.
- Defined the eight required correctness properties and separated runtime checks, tests, formal specifications, and mechanically checked proofs.
- Documented architecture, fault-injection hypotheses, and a fair benchmark protocol.
- Created the requested local directory structure with implementation placeholders only.

## Technical decisions

- The project baseline is four-neighbor unweighted BFS with a FIFO queue and mark-on-enqueue visitation.
- The protocol uses zero-based row/column coordinates and a deterministic up/right/down/left neighbor order.
- Successful paths include both endpoints; `moves` counts edges. Unreachable results have null path and moves.
- The contract caps width and height at 256 (65,536 cells maximum) to make input/resource bounds explicit.
- JSON Schema is the interchange contract; whether the Rattle standard library can parse JSON remains open. Parsing/serialization must not be silently included in a core algorithm benchmark.
- The Rattle engine remains a placeholder until the real compiler bootstrap and a minimal checked-proof feasibility experiment succeed.

## Not claimed

No Rust engine, Rattle engine, frontend, proof, compilation result, benchmark, or production-readiness claim was created. The active GitHub Actions run was not modified, canceled, restarted, or triggered again.

## Approval boundary

Phase 01 foundation work is complete. Stop here and wait for approval before implementing an engine or frontend.
