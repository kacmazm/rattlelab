# Fault-injection experiment plan

No mutants have been implemented or run. Once both engines and the proof path exist, introduce one controlled mutation at a time, retain the source diff and complete logs, and report whether a runtime fixture, test, formal specification, or mechanically checked proof detects it.

| Mutation | Target property | Planned evidence |
| --- | --- | --- |
| Construct neighbors without boundary guards | Grid boundary safety | `boundary-start` fixture plus the boundary theorem; expect an out-of-bounds failure in the mutant. |
| Treat blocked cells as walkable | Obstacle avoidance | `obstacle-detour` fixture and path obstacle predicate. |
| Permit diagonal steps | Valid adjacent movement | Path adjacency validator and adjacency theorem. |
| Corrupt predecessor assignment during reconstruction | Path continuity and endpoints | Start/end and continuity checks. |
| Replace FIFO queue with a stack | Shortest-path optimality | `depth-first-counterexample` has a six-move BFS route; a suitable DFS order can return a longer route. |
| Return unreachable without exhausting the search | Destination reachability | `straight-line` fixture and reachability specification. |
| Re-enqueue already discovered vertices without a finite bound | Termination/resource behavior | Timeout/resource evidence only for tests; a termination theorem must rule out the behavior universally. |

The goal is to report what each evidence layer catches. A rejected example is not, by itself, proof that every faulty implementation is rejected.
