# Phase 03.2.1.3 — Grid Contract Corrections

## Initial local correction

This report addresses the nine contract diagnostics from [Grid validation run 50895161964](https://github.com/kacmazm/rattlelab/actions/runs/50895161964). The local Grid contract source was corrected using the pinned Rattle checkout at `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

The initial edits were local proposals based on upstream model conventions. The coordinate implementation and Grid runtime statements/tests were not changed. The controlled run below then supplied compiler evidence that identified an additional old/new reference-state error; no source correction or retry was made after that run.

## Diagnostic-by-diagnostic analysis

| # | Original diagnostic | Root cause | Local correction | Pinned upstream evidence | Remaining uncertainty |
|---|---|---|---|---|---|
| 1 | `Grid is not in scope` at the `grid : Grid` binder in `Grid::new` | A contract inside an `impl Grid` refers to the implementation type through its self type; naming `Grid` is not in scope in this contract context. | Changed the binder to `(grid : Self)`. | `tests/prover/clause_names/src/lib.rt:11-16` uses `(other : Self)` in a method contract inside `impl Point`. | The syntax is established upstream; acceptance in this exact constructor and generated `Option` model has not yet been rechecked by the compiler. |
| 2 | `Grid is not in scope` at the second `grid : Grid` binder | Same type-scope issue as diagnostic 1. | Changed the binder to `(grid : Self)`. | Same `Self` contract example at `tests/prover/clause_names/src/lib.rt:11-16`. | Same as diagnostic 1. |
| 3 | ``bool` is not in scope; did you mean `Bool`?` | The contract binder describes a mathematical value, so it needs AnTT's logical `Bool`, not the runtime type spelling `bool`. | Changed `(blocked : bool)` to `(blocked : Bool)`. | `library/core/src/cmp/scalars.rt:114-121` uses `(it : Bool)` to describe the result of a runtime `Result<bool, bool>`; lines 125-130 do the same for runtime `Option<bool>`. | The expression now follows upstream logical typing. The complete contract still needs checker validation. |
| 4 | ``!coordinate.is_in_bounds`: no module, record or data type `!coordinate` is in scope` | Runtime `!` syntax is not the AnTT logical negation form, and method-call syntax is not valid for this model predicate. | Replaced the expression with `¬ (specs.InBounds coordinate.row coordinate.col self.dimensions.width self.dimensions.height)`. | Logical negation with parentheses appears in `tests/prover/claims/rows/src/main.rt:7,13` and `library/os/src/thread_local.rt:108`. | Negation itself is established. Whether the generated `self.dimensions` model has the expected projection is unverified remotely. |
| 5 | ``Coordinate` has no field `is_in_bounds`; fields that can be named are `row`, `col`` | The logical model of `Coordinate` exposes data fields, not its runtime method. | Replaced the method reference with `specs.InBounds` applied to the coordinate's row/column and dimensions' width/height. | The predicate definition is in local `engines/rattle/specs/Lib.antt:17-18`; the accepted coordinate contract uses it in `engines/rattle/src/coordinate.rt:17`. This uses the public logical predicate rather than treating a runtime method as a model field. | The predicate is defined as `row < height × col < width`; method behavior is still a runtime fact to establish through the generated contract proof. |
| 6 | Same `!coordinate.is_in_bounds` parse error in `set_obstacle` | Same runtime/logical syntax mismatch as diagnostic 4. | Replaced with the parenthesized logical negation of `specs.InBounds`. | Same upstream negation examples as diagnostic 4; predicate definition at `engines/rattle/specs/Lib.antt:17-18`. | The implications from implementation branches to this postcondition remain for remote proof checking. |
| 7 | `expected an expression, found ')'` at `self.new.occupied.len()` | AnTT contracts reason over the vector's mathematical model, not by invoking the runtime `len()` method on the state projection. | Replaced both method calls with `length self.new.occupied ≡ length self.old.occupied`. | Vec's `Owns` model declares `ghost Value = { List T }` at `library/third_party/rust/alloc/src/vec.rt:65-69`; Vec `len` specifies `result ≡ length self.now` at `:417-418`. Other owned-list model contracts use `length` directly, e.g. `library/alloc/src/vec/gap.rt:78-89`. | Direct old/new field projections depend on the generated Grid model. The compiler must confirm the exact projection types. |
| 8 | ``.now` projects from a record, but this has type `...vec-Vec-Value Bool ...`` in `CellUpdated` | The Grid field projection already denotes Vec's logical list value. Appending `.now` attempts to project a state record from that list. | Changed `self.old.occupied.now` and `self.new.occupied.now` to direct `self.old.occupied` and `self.new.occupied`. | Vec's logical value is a `List T` (`alloc/src/vec.rt:65-69`); state projections such as `self.old`/`self.new` are used directly in `library/alloc/src/vec/gap.rt:130-134`. | Exact generated field-model projection must still be confirmed by AnTT. |
| 9 | Same `.now` projection error in `StorageUnchanged` | Same Vec logical-value/state projection mismatch as diagnostic 8. | Uses direct `self.old.occupied` and `self.new.occupied` list values. | Same upstream Vec and old/new examples as diagnostic 8. | Same as diagnostic 8. |

## Contract surface audit

The Grid contract expressions were reviewed together with the two local AnTT modules:

- `StorageLengthMatches` and `AllWalkable` retain their constructor postconditions. The constructed Grid's `occupied` model is passed directly as a `List Bool`.
- `CellReadMatches` remains the read postcondition. It relates the stored logical list, the row-major index, and the actual `Option<bool>` result.
- `CellUpdated` remains the successful-write postcondition and still equates the resulting list to `set before index value`.
- `StorageUnchanged` remains the failed-write postcondition.
- The mutation contract continues to state that dimensions and storage length are preserved.
- Invalid-coordinate conditions use `¬ (specs.InBounds ...)`; valid coordinates use the same `InBounds` definition used by the accepted coordinate contract.
- `specs/Lib.antt` already declares the necessary mathematical `Bool`, `List`, `Option`, `length`, and list operations. Its five semantic predicates were not changed.
- `proofs/Lib.antt` was not changed. No proof assumptions, axioms, admits, or bypasses were added.

The source implementation still performs the explicit index-vs-vector-length check before reading or writing. This report does not claim that the safety obligations, semantic predicates, or generated theorem actions have been accepted.

## Checks performed

- `git diff --check`: passed.
- Grid evidence validator regression suite (`bash scripts/test-grid-evidence.sh`): passed all positive and negative cases, including `SUCCESS`, numeric zero, failed command, missing/failed theorem evidence, changed compiler hash, contradictory exit status, malformed BEP, and missing BEP.
- Static source audit: all five named semantic predicates remain present in `specs/Lib.antt` and are referenced by the Grid contracts; the accepted coordinate source has no diff.
- Rattle compilation and theorem checking: not run, as required by the local-only boundary.

## Current status

The initial nine contract-scope/model-expression diagnostics no longer appear in the controlled run, but the contracts are still rejected because their Grid field access omitted the RefValue/MutValue state projection. All five Grid safety/semantic predicates remain **not evaluated**. The newest compiler diagnostics, run details and upstream evidence are recorded below. No compiler bootstrap, automatic retry, or BFS implementation was performed.

## Controlled validation — run 50899351893

- Run: [50899351893](https://github.com/kacmazm/rattlelab/actions/runs/50899351893)
- Source commit: `2715012ab035048c393fa85260f5c8588d97aaee`
- Upstream: `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel 9.3.1.
- Outcome: job failed after 11m25s. The Grid build command ran for 614.239s (Bazel reported 614.069s elapsed; critical path 608.40s). Dependency preparation succeeded in 34.419s.
- Private vault retrieval and archive/compiler SHA-256 checks passed. Archive: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. Compiler before and after: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.
- Runner: Linux x86-64, Ubuntu 24.04 hosted runner, 4 vCPUs, AVX2. Resource sampler: 133 samples at five-second intervals; peak CPU 100% (4 vCPU-equivalents), peak used RAM 10,350,440,448 bytes, minimum available RAM 6,409,879,552 bytes, 3 GiB swap with 65,536 bytes peak use, minimum available disk 80,619,102,208 bytes. These measurements do not indicate that resource pressure caused the source diagnostics.
- The validator regression step passed. Sanitization and artifact upload passed; artifact `rattlelab-grid-50899351893` (ID `17479819850`, 82,105 bytes) is preserved under ignored `research/artifacts/grid-validation-50899351893/`.
- Runtime target `//tests/rattlelab/grid:grid_test` was skipped because the proof-bearing build failed.

### Exact compiler diagnostics

Both the Grid contract action and test theorem action printed the same five diagnostics:

```text
error: record `RattleOwnership.References.RefValue` has no field `dimensions` — the fields that can be named here are `now`
  --> tests/rattlelab/grid/src/grid.rt:45:111

error: record `RattleOwnership.References.RefValue` has no field `dimensions` — the fields that can be named here are `now`
  --> tests/rattlelab/grid/src/grid.rt:46:71

error: record `RattleOwnership.References.RefValue` has no field `dimensions` — the fields that can be named here are `now`
  --> tests/rattlelab/grid/src/grid.rt:48:62

error: record `RattleOwnership.References.MutValue` has no field `dimensions` — the fields that can be named here are `old`, `new`
  --> tests/rattlelab/grid/src/grid.rt:69:71

error: record `RattleOwnership.References.MutValue` has no field `dimensions` — the fields that can be named here are `old`, `new`
  --> tests/rattlelab/grid/src/grid.rt:75:39
```

These are field-projection/type errors, not rejected arithmetic or semantic proof goals. An immutable reference contract's `self` has a `RefValue` state record; its current value is reached through `self.now`. A mutable reference contract's `self` has a `MutValue` record; its pre-state and post-state are `self.old` and `self.new`. Upstream examples include `library/core/tests/keyed_once/src/lib.rt:68,77` (`self.now.bytes...`), `library/std/src/collections/focus.rt:92` (`self.now.key`), and `library/std/src/collections/hash_map/slots.rt:129,141` (`self.old...`, `self.new...`).

The evidence-supported next expression shape is `self.now.dimensions.width/height` in `is_obstacle`, and `self.old.dimensions.width/height` (or `self.new...` where a post-state is intended) in `set_obstacle`. This is an **unverified proposed correction**. No source edit was made after the run.

| Property / stage | Result |
|---|---|
| The earlier nine name/type/model diagnostics | Not repeated in this run; this alone is not contract success. |
| Five new RefValue/MutValue projection errors | Rejected during contract checking. |
| `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, `StorageUnchanged` | Not evaluated as accepted Grid properties. |
| Generated Grid `needs` proof fields | Not evaluated; contract elaboration failed first. |
| Grid runtime tests | Not evaluated; test step skipped. |
| Vault archive/compiler hashes | Verified and unchanged. |
| Evidence validator regression suite | Passed. |

No automatic retry was started. The next source correction requires review/approval before another run.
