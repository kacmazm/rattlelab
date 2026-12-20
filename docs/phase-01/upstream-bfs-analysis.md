# Upstream BFS maze analysis

## Revision examined

Both files below were read from the untouched official checkout at commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

- [`maze/src/main.rt`](../../research/upstream/rattle/tests/first_programs/maze/src/main.rt)
- [`maze_solver/src/main.rt`](../../research/upstream/rattle/tests/first_programs/maze_solver/src/main.rt)

These are two Rattle Rust-dialect examples, not a Rust-versus-Rattle pair. Each starts with `#![dialect(Rust)]`, uses `std::collections::VecDeque`, pushes newly discovered cells onto the back, and removes work from the front. Both record a predecessor before enqueueing, so each walkable cell is queued at most once. Both reconstruct by following predecessors from the destination and reversing the collected sequence.

| Concern | `maze` | `maze_solver` |
| --- | --- | --- |
| Grid representation | Fixed array of row strings converted to `Vec<Vec<char>>` | One multiline string converted to `Vec<Vec<char>>` |
| Start/exit handling | `locate` returns `Option`, then `expect` panics if either marker is absent | `find_tile` returns `Option`; `?` turns missing markers into `None`, the same result used for an unreachable exit |
| Search signature | `shortest_path(grid, start, end)` | `shortest_path(grid)` locates both endpoints internally |
| Neighbor order | Up, down, left, right | Up, down, left, right |
| Display | Marks intermediate cells with `.` | Marks intermediate cells with `*` |
| Runtime output test | `maze/expected.txt`, reports 20 steps | `maze_solver/expected.txt`, reports 18 steps |

Both neighbor functions compute unsigned `row - 1`, `row + 1`, `col - 1`, and `col + 1` without checking boundaries first. Their comments explain the precondition: each sample has a solid outer wall. Since wall cells are never enqueued, search expands only interior cells for these particular inputs. This is an input-specific assumption, not a general boundary-safe grid algorithm.

Both functions allocate `came_from` using `grid.len()` and `grid[0].len()`, then index it using generated coordinates. They do not validate an empty or ragged grid, out-of-range endpoints, blocked endpoints, duplicate endpoint markers, or a malformed obstacle layout. `locate`/`find_tile` choose the first matching marker. Any tile other than `#` is traversable. The code therefore illustrates BFS and predecessor reconstruction, but its accepted-input behavior is narrower than the RattleLab contract.

The two BUILD targets use upstream `program_test` rules and checked-in expected output. Upstream `tests/first_programs/README.md` says these examples have no hand-written contract or proof; their verdict only establishes the configured program-verdict condition. The examples and expected output do not establish boundary safety, obstacle avoidance, reachability completeness, termination, or shortest-path optimality as universal theorems.

## RattleLab decisions derived from the examples

1. Keep the useful algorithm pattern: FIFO queue, mark-on-enqueue, predecessor map, reverse reconstruction.
2. Replace the solid-wall assumption with explicit bounds-safe neighbor generation.
3. Validate dimensions, endpoints, and obstacle coordinates before indexing.
4. Give both engines the same explicit neighbor order and JSON data contract.
5. State the BFS invariants and desired theorems independently of these examples; do not call upstream runtime tests proofs.

The main upstream source files are preserved unchanged.
