# Verification properties and evidence plan

This document defines the intended claims. The Phase 02 Rust engine now has runtime validation and finite tests for several of them; no Rattle formal specification or mechanically checked proof has been implemented.

## Mathematical model

For a valid request, define vertices as grid coordinates `(r,c)` with `0 <= r < height`, `0 <= c < width`, and coordinates absent from the obstacle set. An undirected edge joins two vertices exactly when their Manhattan distance is one. The request is valid when dimensions are within contract limits, both endpoints are in bounds and walkable, and each obstacle coordinate is in bounds and unique.

For a `found` result, `path` is a finite list of vertices and `moves = length(path) - 1`. For an `unreachable` result, no graph path exists from start to destination.

## Required properties

| Property | Intended statement | Runtime/test evidence | Future formal statement |
| --- | --- | --- | --- |
| Grid boundary safety | Every coordinate used to index a grid or predecessor array is in bounds; neighbor generation at edges is safe. | Boundary-start fixture and malformed-coordinate rejection. | Every expanded coordinate and every indexed neighbor satisfies the row/column bounds; safe neighbor construction never underflows or overflows. |
| Obstacle avoidance | No returned path coordinate is blocked. | Obstacle-detour and endpoint-blocked cases. | For every `p` in a found path, `p` is not in the obstacle set. |
| Valid adjacent movement | Every consecutive pair is an orthogonal one-cell move. | Fixture path validator checks Manhattan distance one. | For all consecutive path elements `p,q`, `|p.row-q.row| + |p.col-q.col| = 1`. |
| Path continuity | A found path is an ordered, connected sequence from start to destination. | Exact start/end and pairwise-adjacency checks. | First element equals start; last equals destination; every adjacent pair is an edge. |
| Correct start and destination | A found result begins at the requested start and ends at the requested destination. | Exact expected-result fixtures. | Endpoint equalities above; if start equals destination, the unique zero-move result is `[start]`. |
| Unreachable handling | `unreachable` is returned exactly when no valid path exists. | Disconnected fixture and small exhaustive cases later. | Result status is equivalent to graph reachability; `unreachable` has null path and moves. |
| Algorithm termination | Search and path reconstruction terminate for every valid bounded request. | Timeouts only catch selected hangs; they do not prove totality. | A finite-state/discovery measure decreases or a well-founded measure bounds each loop; predecessor reconstruction is bounded by discovered vertices. |
| Shortest-path optimality | A found path has minimum edge count among all valid paths. | Fixture distances and comparison with a separately implemented oracle. | For every valid path `q` between endpoints, `moves(path) <= length(q)-1`; BFS queue order and first discovery preserve distance labels. |

## Evidence vocabulary

- **Runtime validation:** Executable checks reject bad request data before unsafe indexing. This does not prove the search loop.
- **Test:** A finite input/output example passes. Tests can miss cases and are not universal proofs.
- **Formal specification:** An AnTT proposition describes an intended property. A proposition alone is not an implementation proof.
- **Mechanically checked proof:** A complete proof term is checked by the pinned AnTT/Rattle verification workflow with no holes. Its exact theorem, toolchain revision, command, and logs must be recorded. This is conditional on the documented trusted base and does not establish that the specification captures every product requirement.

## Proof work order after environment validation

1. Prove bounded coordinate and neighbor lemmas for validated inputs.
2. Prove each predecessor edge is legal and walkable, then prove reconstructed path endpoints and continuity.
3. Prove finite search termination and equivalence between exhaustion and unreachability.
4. Prove BFS distance monotonicity and shortest-path minimality.

The upstream feasibility report classified shortest-path optimality and destination reachability as requiring further investigation. These milestones remain unproven until the real compiler and AnTT checker accept them.
