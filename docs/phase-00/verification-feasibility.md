# Verification feasibility

This is a repository-evidence-based preliminary assessment, not a claim that any Rattle pathfinding proof has been written or checked. Rattle contracts are mathematical AnTT propositions, checked statically; they are not runtime assertions. A successful proof only establishes the encoded proposition under the toolchain's trust assumptions. A runtime simulation or test is separate evidence.

| Property | Classification | Evidence and remaining work |
| --- | --- | --- |
| Grid boundary safety | Likely feasible | The repo contains runnable Rust-dialect maze examples, but they explicitly assume an outer wall and carry no boundary contract. The Rattle skill demonstrates a total vector-search example with contracts and loop invariants. Need formalize bounds and prove every generated coordinate is valid without relying on a wall assumption. |
| Obstacle collision avoidance | Likely feasible | Maze examples check walls at runtime, not in a theorem. AnTT/Rattle contracts can state a path property; no obstacle-avoidance proof exists in the checkout. Need formalize occupancy and connect the model to the implementation input. |
| Valid adjacent movements | Likely feasible | Maze neighbor generation is present in ordinary Rust-dialect examples; list and natural-number reasoning plus contracts are available. No theorem states each emitted pair is adjacent. |
| Path continuity | Likely feasible | Maze examples reconstruct a predecessor path at runtime. No continuity theorem was found. Need model the path list, including empty, singleton, and non-empty cases. |
| Destination reachability | Requires further investigation | Runtime BFS examples return a path or `None`, but have no contract. Termination of loops can be expressed in total Rattle using loop invariants/measures; a proof connecting finite-grid BFS to reachability has not been demonstrated. |
| Algorithm termination | Likely feasible | `#[total]` is a language feature requiring termination, and Rattle's agent skill explains a `loop-i-measure` invariant. The BFS examples are Rust dialect and make no termination claim. A BFS termination theorem remains to be built and checked. |
| Shortest-path optimality | Requires further investigation | There is executable BFS code named `shortest_path` in ordinary Rust-dialect maze examples, but no contract or proof by hand. No graph shortest-path proof was found. Need specify graph/path length/unreachable case and prove minimality; proof effort is unmeasured. |

No classification here is based on a Rattle compiler run. The checked-in maze programs are runtime-tested ordinary Rust-dialect examples, not formally verified algorithms. Phase 01 should not begin until a pinned compiler is available and a minimal feasibility experiment demonstrates selected properties with checked AnTT proof terms. Treat shortest-path optimality as a separate proof milestone.

Source evidence in the pinned checkout: `rattle/tests/first_programs/maze`, `maze_solver`, `rattle/tests/first_programs/README.md`, `skills/rattle/SKILL.md` (loop invariants and measures), and `rattle/docs/GUIDE.md` (contracts and totality). See [Rattle research](rattle-research.md) for the pinned commit.
