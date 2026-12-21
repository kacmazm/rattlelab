# Phase 03.2.1.1 — Grid Compilation Corrections

## Status

Prepared locally only. This correction has **not** been compiled by Rattle or checked by AnTT. No workflow was dispatched, no compiler was bootstrapped, no source was committed or pushed, and BFS was not started. The accepted coordinate implementation and all Grid specifications/proof files are unchanged.

## Corrections

Run 50886546699 reported that `Vec<bool, Global>` has no methods named `at` or `at_mut`, and that three boolean expressions in `set_obstacle` were incompatible with its inferred unit return type.

- `Grid::is_obstacle` now reads with `self.occupied[index]`.
- `Grid::set_obstacle` now declares `-> bool` and writes with `self.occupied[index] = blocked`.
- Both methods retain an explicit `index >= self.occupied.len()` early return immediately before indexing. No unchecked access was added.
- Specs and proof declarations were not changed. `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, and `StorageUnchanged` remain as before.

## Pinned upstream basis

The pristine checkout is pinned at `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

- `library/alloc/src/vec/bounds.rt` implements `Index<usize>` and `IndexMut<usize>` for the standard `Vec<T>`, delegating to `slice::checked_index` and `slice::checked_index_mut`. It does not define `Vec::at` or `Vec::at_mut`.
- `library/core/src/ops/index.rt` defines the indexing traits. `IndexMut` exposes the old element, the written element, and resulting owner state through its `index_mut_gives` contract.
- `library/core/src/slice.rt` specifies `checked_index_mut`: the index must be below the old slice length, the returned reference names the old element, and write-back makes the new slice equal `specs.slice.set old index new_value`. Its only panic condition is an out-of-bounds index.
- `library/core/specs/Sequences/Slice.antt` defines `LendsAt` using the same `set` relation. This is the semantic basis for the existing `CellUpdated` postcondition and for preserving other cells.
- `library/std/tests/collections/deque_loops/src/main.rt` demonstrates indexed reads and writes (`queue[index]`, `queue[1] = 7`) with the standard collections API.
- The `at`/`at_mut` examples in `tests/programs/vec/vec/src/lib.rt` are methods on that standalone test crate's custom Vec. In `library/alloc/src/vec/block.rt`, similarly named methods are on `Slots<T>`, not the public standard Vec. These were the sources of the mistaken API assumption.

The extra guards remain even though the `Index` contracts also impose a bound. They make the precondition explicit at each use. Rattle still must mechanically discharge the corresponding indexing safety and write-back obligations; the guards are not proof evidence by themselves.

## Runtime test updates

`engines/rattle/src/grid_tests.rt` now covers:

- A rectangular 4×3 grid, obstacle set and clear, and several adjacent cells remaining walkable after both mutations.
- Invalid row and column reads returning `None`, invalid writes returning `false`, unchanged storage length, and all 12 observable cells retaining their pre-write values after invalid writes.
- A 256×256 grid with a write and clear at `(255, 255)`, while retaining the 65,536-cell count.
- Existing 1×1 empty-grid construction.

These are prepared runtime checks. They do not establish universal semantic properties or substitute for AnTT proofs.

## Proof obligations and status

All properties below remain **unverified** until a proof-bearing Grid build succeeds. The source corrections do not remove or weaken any contract.

| Obligation | Expected evidence after compilation |
| --- | --- |
| Row-major index conversion and bounds | `flat_index` guarantees the returned index is representable and below the cell count |
| Read indexing safety | Explicit length guard discharges `Index`/slice index fit (`index < length occupied.now`) |
| Read semantics | `Index`/slice pick result connects to `CellReadMatches` |
| Mutable indexing safety | Explicit length guard discharges `IndexMut` fit against the old vector length |
| Write-back semantics | `IndexMut`'s `set` relation connects to `CellUpdated` |
| Other cells unchanged after a valid write | Follows from the upstream `set` model, subject to checked contract composition |
| Length preserved by valid mutation | `set` preserves list length; existing `self.new.occupied.len() ≡ self.old.occupied.len()` still needs checking |
| Invalid write leaves storage unchanged | Early returns precede indexing/mutation; existing `StorageUnchanged` obligation still needs checking |
| Construction length and all-walkable state | Existing `StorageLengthMatches` and `AllWalkable` obligations remain unchanged and unverified |

The prior run's object/body errors prevented trustworthy evaluation of Grid proof fields. No new compiler result is available for this corrected source.

## Local checks

- `git diff --check`: passed.
- Search of `engines/rattle/src/grid.rt` and `grid_tests.rt` for `.at(` and `.at_mut(`: no remaining calls.
- Manual comparison against the pinned standard Vec, Index/IndexMut, slice indexing contracts, and standard-library indexing examples: completed.
- `scripts/test-grid-evidence.sh`: passed all positive and negative BEP regression cases; validator shell syntax checks also passed. These are infrastructure checks and do not compile or prove this Grid source.
- Rattle compilation, AnTT theorem checking, and runtime tests: **not run**, per scope and because the local macOS environment has no Rattle executable.

## Changed files and boundary

- `engines/rattle/src/grid.rt`
- `engines/rattle/src/grid_tests.rt`
- `docs/phase-03/phase-03.2.1.1-report.md`

No workflow, compiler vault, validator, coordinate source, Grid contract, proof file, or Rust engine was changed. The next step is review of this local diff. A remote validation requires separate approval.
