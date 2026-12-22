# Phase 03.2.1.11 — Contract Completeness Audit

## Scope and evidence

This is a source and contract audit against the pristine Rattle checkout pinned at `3237c1496bb7566637d2bacf51c67d8c984d4e56`. It includes the exact failure from run [51022018736](https://github.com/kacmazm/rattlelab/actions/runs/51022018736). The original audit made no compiler bootstrap, workflow edit, commit, push, or dispatch. After the user approved this audit, the existing manual `.dev` workflow was minimally extended to include cold and repeated `coordinate-impl-Coordinate-is_in_bounds` trials alongside its existing `is_valid` and `flat_index` selectors. The full Grid validation workflow was not modified.

The one concrete source correction authorized by this audit is prepared locally: `Coordinate::is_in_bounds` now states a bidirectional boolean contract. It matches the unchanged runtime expression and the existing `specs.InBounds` definition. The correction is **unverified** until a Rattle/AnTT run checks it. Other Grid contracts were reviewed but not changed.

## Run 51022018736: exact blocker

The checker rejected `coordinate-flat_index` field `returns-then-not-is_in_bounds-clause-unnamed-5`:

```text
error: change the statement, or bring in a hypothesis that rules out the values shown — `grind`: the goal does not follow.
  --> tests/rattlelab/grid/proofs/Lib.antt:32:61
32 |   returns-then-not-is_in_bounds-clause-unnamed-5 = λ known. grind;
                                                               ^^^^^
      The hypotheses hold, and the goal fails, where it asks for
      `option-Option-make-None {𝓁} ℕ ≡ some (known.args.coordinate.row * known.args.dimensions.width + known.args.coordinate.col)`
      at width=1, row=0, col=0, height=1, and `known.is_valid.result=true`
```

The diagnostic's exact proposition is `None ≡ Some (row * width + col)`. It does not print the complete `known` record, so no additional hypothesis is attributed to it. The current `flat_index` body returns `None` only when `dimensions.is_valid()` is false or `coordinate.is_in_bounds(dimensions)` is false. In this counterexample `is_valid.result=true`; `(0,0)` is in bounds for `1×1`; therefore the remaining modeled early-return route is `is_in_bounds.result=false`. This is a source/control-flow inference supported by the counterexample, not a claim that the compiler printed the missing `is_in_bounds` field.

The run's two selectors both exited 1. Seven other `flat_index` fields emitted no diagnostic, but the run is a failed `.dev` trial and is not a full crate acceptance result. No Grid runtime tests ran. The compiler hashes remained unchanged; resource and timing evidence remains in the Phase 03.2.1.10 report and ignored run artifact.

## Contract completeness matrix

| Function | Input domain and runtime branches | Current mathematical guarantees | Facts callers need / dependencies | Gap or counterexample status |
|---|---|---|---|---|
| `GridDimensions::is_valid` | Any pair of `u16`. Returns conjunction of width/height `> 0` and `≤ 256`; one boolean branch. | `result=true ↔ DimensionsValid(width,height)` (source `coordinate.rt:35-43`). | `flat_index` needs both `¬DimensionsValid → None` and valid dimensions to rule out the invalid-dimension early return. | Bidirectional source contract is present. Its proof field is `grind`; run 51022018736 had no diagnostic at that field, but because the selector failed elsewhere this is not independent acceptance. `DimensionsValid` is the product of the two 1–256 bounds (`specs/Lib.antt:11-15`). |
| `Coordinate::is_in_bounds` | Any `u16` coordinate and dimensions, including zero or otherwise invalid dimensions. Returns `(row < height) && (col < width)`. | Before this local edit: `result=true → InBounds`. Prepared: `result=true ↔ InBounds` (`coordinate.rt:15-20`; predicate at `specs/Lib.antt:17-18`). | `flat_index` needs `InBounds → result=true` to exclude the `None` branch for a valid in-bounds coordinate, and `¬InBounds → result=false` to establish the correct `None` branch. | Concrete gap indicated by run 51022018736. Runtime expression is definitionally the two conjuncts of `InBounds`, so iff is justified. The changed proof is not yet compiler-verified. No dimension-validity precondition is needed for this local equivalence. |
| `flat_index` | Any coordinate and dimensions. Branches: invalid dimensions → `None`; valid dimensions but out of bounds → `None`; valid dimensions and in bounds → `Some(row*width+col)`. Casts and arithmetic occur only after both guards. | Five source clauses: successful index is below `CellCount`; successful index equals row-major formula; invalid dimensions produce `None`; out-of-bounds produces `None`; valid + in bounds produces the exact `Some` (`coordinate.rt:46-81`). | Depends on both iff contracts above. Grid indexing additionally depends on the result index being below storage length, via `StorageLengthMatches` and the arithmetic bound. | The run 51022018736 failure is the missing `is_in_bounds` converse. The seven other fields without diagnostics in that focused run are not a full theorem verdict. The separate `grid-row-major-index-below-cell-count` lemma is present but explicitly unverified (`proofs/Lib.antt:39-54`). |
| `Grid::new` | Any dimensions. Invalid dimensions return `None`; valid dimensions create a vector of `width*height` false values and return `Some(Grid)` (`grid.rt:19-39`). | On success, storage length matches cell count and all cells are walkable. The ghost invariant also requires valid dimensions and matching length (`grid.rt:8-16, 21-26`). | Constructor must establish both ghost invariant components. Callers need a direct invalid-dimensions → `None` fact if they reason from the constructor contract alone, plus successful result dimensions correspondence if they need to connect returned grid dimensions to input. | Runtime body establishes these facts, but the public postconditions state only success implications for length and AllWalkable. Audit identifies missing explicit branch facts; no Grid theorem evidence confirms whether generated obligations already suffice. Do not add clauses until the exact needs context is captured and the intended public semantics are selected. |
| `Grid::is_obstacle` | Valid `Grid` invariant; any coordinate. `flat_index=None` returns `None`; a `Some` index that fails the defensive vector-length test returns `None`; otherwise returns `Some(occupied[index])` (`grid.rt:46-68`). | `Some` implies coordinate is in bounds; out of bounds implies `None`; in bounds implies `CellReadMatches` at row-major index (`grid.rt:48-55`). | Needs valid dimensions + storage length invariant, the `flat_index` exact success/None semantics, safe cast/index bounds, Vec's list-model relation, and `get_elem?` result equality. `CellReadMatches` is `get_elem? cells index ≡ result` (`specs/Lib.antt:29-30`). | Full semantic postcondition exists, but run history shows these Grid needs were not yet checked past earlier errors. In-bounds → `Some` should follow from invariant + complete `flat_index` + length; the current read-match clause alone does not syntactically state an existential success result. Confirm actual generated goals before proposing another clause. Defensive `index >= len` is unreachable only if the invariant and flat-index bound are available. |
| `Grid::set_obstacle` | Valid Grid invariant; any coordinate and bool value. `flat_index=None` returns false; index failing defensive length test returns false; otherwise writes one cell and returns true (`grid.rt:70-98`). | Invalid coordinate → false; dimensions preserved; storage length preserved; true → `CellUpdated`; false → `StorageUnchanged` (`grid.rt:72-84`). | Needs `flat_index` total semantics plus invariant to show in-bounds coordinates reach the write, and `IndexMut` safety. Needs the Vec update model and state projection semantics to prove one-cell update and unchanged length/storage on false paths. | The contract does not explicitly guarantee `InBounds → result=true`. The defensive length fallback makes that depend on constructor/type invariant and flat-index/storage-length facts. Do not add this converse by assumption; inspect exact generated obligations after the coordinate iff correction is checked. All five semantic predicates are retained. |

### Contract branches requiring attention

- A postcondition of the form `result = true → P` does not establish `P → result = true`. This is exactly the `is_in_bounds` gap.
- For `Option<T>`, account for both directions needed by callers: branch conditions that imply `None`, and the valid condition that implies the exact `Some` value. The current `flat_index` clauses express those intended cases; their generated proofs still need checking.
- `Grid::new` has a runtime invalid branch but currently has success-only postconditions. That is a potential caller-facing completeness issue, not yet a confirmed compiler error. If callers need the negative branch, a contract clause should state it and be proved.
- `is_obstacle`/`set_obstacle` include defensive length-failure branches. With a valid Grid invariant and correct flat index, those branches should be unreachable for in-bounds coordinates. Keep the guards unless a reviewed proof and implementation change establish a simpler safe path.

## Proposed local correction

Before:

```rattle
ensures { result ≡ true → specs.InBounds self.row self.col dimensions.width dimensions.height }
```

After:

```rattle
ensures { (result ≡ true) ↔ specs.InBounds self.row self.col dimensions.width dimensions.height }
```

The source implementation remains:

```rattle
self.row < dimensions.height && self.col < dimensions.width
```

The current proof entry `coordinate-impl-Coordinate-is_in_bounds = record { returns = λ known. grind }` remains unchanged. One existing `ensures` clause still maps to the generated `returns` field; no generated needs naming change is assumed without compiler output. The iff is directly supported by pinned examples at `library/heap/src/alloc.rt:324-329` (`is_small`) and `library/heap/src/size.rt:72-75` (`is_natural`). Those examples establish syntax, not acceptance of this RattleLab proof.

## Caller dependency graph

```mermaid
flowchart TD
  D[GridDimensions::is_valid iff] --> F[flat_index branch completeness]
  B[Coordinate::is_in_bounds iff] --> F
  F --> I[Grid::is_obstacle index and lookup]
  F --> S[Grid::set_obstacle index and mutation]
  N[Grid::new constructor] --> G[Grid ghost invariant]
  G --> I
  G --> S
  V[Vec Index/IndexMut and list model] --> I
  V --> S
  L[native.List get_elem? / set semantics] --> I
  L --> S
```

The invariant in `Grid` is `DimensionsValid dimensions.width dimensions.height × StorageLengthMatches ... occupied` (`grid.rt:12-15`). Constructor establishes it; Grid methods must preserve it. `set_obstacle` explicitly promises unchanged dimensions and list length. Its `CellUpdated` postcondition captures the mathematical update as `after ≡ set before index value`; the predicate definition is at `specs/Lib.antt:32-33`. `StorageUnchanged` captures false-return behavior at `specs/Lib.antt:35-36`.

## Upstream patterns and proof diagnostics

### Contracts and invariants

- Pinned boolean iff contracts: `research/upstream/rattle/library/heap/src/alloc.rt:324-329`, `size.rt:72-75`.
- Pinned `Option` result contracts: `research/upstream/rattle/examples/zlib/decompress/src/main.rt:41-57` specifies an exact `twin.decode` result while returning `Some(data)` or `None` on explicit branches; `examples/zlib/format/src/bits.rt:36,54` gives success-case `Some` bounds. The secondary `llm.rattle` `dot/src/lib.rt:488-507` has `try_dot`: equal lengths and bounded length imply `Some(exact sum)`; implementation returns `None` otherwise. These are patterns, not authority for RattleLab's proofs.
- Ghost invariants and lifecycle requirements: pinned `docs/GUIDE.md:110-143`; constructor example `Even` demonstrates that construction must prove its ghost predicate and that clients may assume it for a value of the type.
- Vec mathematical model is a list: `library/third_party/rust/alloc/src/vec.rt:65-70`; `Vec::len` says `result ≡ length self.now` at `:417-420`.
- Index safety: `library/alloc/src/vec/bounds.rt:11-26` gives `Index` panic condition `length self.now ≤ index` and `IndexMut` condition `length self.old ≤ index`. Explicit bounds checks in Grid remain adjacent to indexing.
- List indexing/update lemmas: `library/alloc/specs/Lemmas/Rules.antt:13-65`; `native.List.get_elem?` and `set` are the actual model operations imported by `specs/Lib.antt`. Use the exact applicable lemma types rather than assuming Rust Vec semantics are automatically present in AnTT.
- Explicit composition patterns: the pinned `examples/zlib/zip/proofs/Lib.antt:15-56` names intermediates, rewrites with known postconditions and composes imported lemmas. `docs/GUIDE.md:147-165` explains each generated needs field and `known` context.

### Complete needs context

The pinned guide says an open goal is printed with what is known at that point, and documents `?` for an unfinished proof (`research/upstream/rattle/docs/GUIDE.md:145-165`). It documents `.dev` plus `--only PREFIX` for narrow iteration at lines 30-33. For the current issue, the saved diagnostic provides a counterexample and field name but not the complete `known` record. The approved trial first checks the unchanged proof term against the iff contract. If it still fails, a diagnostic-only follow-up can replace just that target term with `?` and rerun its narrow selector to ask AnTT for the expected type/context; that requires separate approval because the current approval authorizes one workflow dispatch only. A hole is diagnostic, not a proof bypass, and cannot count as accepted proof. If `.dev` still omits full context, collect generated needs artifacts and full clean-target logs; do not claim hidden hypotheses.

### Secondary reference: `llm.rattle`

The public `bruce3401/llm.rattle` repository is secondary evidence only; its README describes a research-preview project and Rattle limitations. Its `dot/src/lib.rt` organizes contracts with named clauses and uses `try_dot` to state an exact success result under preconditions, with the implementation returning `None` otherwise. Its `dot/` structure separates `src/`, `specs/` and multiple proof modules (`Code`, `Invariants`, `Lanes`, `Lib`, `Sums`). The project demonstrates a workable decomposition style, but no RattleLab proof is considered accepted because that project builds.

## Local checks and status before approved trial

- `git diff --check`: to be run before handoff.
- `scripts/test-grid-evidence.sh`: to be run before handoff; this validates evidence parsing only.
- No Rattle compiler or Bazel theorem target was run during the audit. A single focused workflow is now approved and prepared; its result is appended below after execution.
- `Coordinate::is_in_bounds` iff: **unverified local source correction**.
- `GridDimensions::is_valid` iff: present locally; this audit's run did not independently establish its proof.
- `flat_index` and all Grid semantic/safety obligations: **not fully verified**.
- No runtime test results were produced by run 51022018736.
- No other Grid contract, proof term, runtime code, or test was changed. The `.dev` workflow adds only the requested `is_in_bounds` selector pair.

## Recommended next validation

The approved workflow checks `coordinate-impl-GridDimensions-is_valid`, `coordinate-impl-Coordinate-is_in_bounds`, and `coordinate-flat_index`, cold and repeated, preserving compiler hash checks and exact diagnostics. Confirm the new iff's own proof and the formerly failing field separately. Do not start Grid constructor/is_obstacle/set_obstacle work until this dependency layer is accepted. A successful `.dev` result is still incremental evidence; the full Grid build and runtime tests remain required final gates.

## Controlled focused validation — run 51026088057

The audit correction was committed and pushed as `2d54b8b86d44b826d73c3eac4bac9b0ff407b441`. Exactly one manual `RattleLab Grid Development Trial` run was dispatched. It completed successfully in 2m38s: [run 51026088057](https://github.com/kacmazm/rattlelab/actions/runs/51026088057). The job used Ubuntu 24.04.5 x86-64, pinned upstream `3237c1496bb7566637d2bacf51c67d8c984d4e56`, Bazel 9.3.1, and the verified compiler from the private vault. No bootstrap was invoked.

| Selected function | Cold duration / exit | Repeated duration / exit | Actual `.dev` output |
|---|---:|---:|---|
| `GridDimensions::is_valid` | 91.652s / 0 | 0.863s / 0 | “grid passes its trial, given --only coordinate-impl-GridDimensions-is_valid” |
| `Coordinate::is_in_bounds` | 1.505s / 0 | 0.703s / 0 | “grid passes its trial, given --only coordinate-impl-Coordinate-is_in_bounds” |
| `flat_index` | 1.528s / 0 | 0.705s / 0 | “grid passes its trial, given --only coordinate-flat_index” |

Each prefix is named in the compiler's successful stdout, confirming that the selectors matched. The formerly open field `returns-then-not-is_in_bounds-clause-unnamed-5` produced no diagnostic during the selected `flat_index` trial; the `flat_index` selector reported trial success. The updated `is_in_bounds` `returns` proof also passed its selected trial. This is evidence for the selected incremental trial only; it is not a full Grid theorem/build verdict. No runtime target was selected or run.

Vault retrieval passed. Archive SHA-256 was `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 before and after all six calls and in the final runner record was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Dependency preparation exited 0 in 32.008s. All six BEP records show `overallSuccess=true` and `exitCode.name=SUCCESS`. The `.dev` stdout explicitly says that only a build checks the rest and gives a verdict.

Runner samples: 29 samples at 5-second intervals; 4 vCPUs; AMD EPYC 9V45; AVX2; peak CPU 99.65% (3.99 vCPU equivalents); peak memory used 4,760,141,824 bytes; minimum available RAM 12,000,169,984 bytes; swap total 3 GiB with 0 sampled use; minimum available disk 85,978,759,168 bytes. Full sanitized evidence was downloaded to ignored `research/artifacts/grid-dev-51026088057/`; it remains outside Git.

### Proof-hole diagnostics assessment

No proof hole was needed because all three selected trials passed. The pinned guide documents `?` as a way to ask the checker to print what an unfinished proof needs (`research/upstream/rattle/docs/GUIDE.md:145-165`). The previous error did not print the full `known` record. If a later obligation fails, the evidence-supported next diagnostic is a separate narrowly scoped `.dev` experiment that temporarily replaces only that proof term with `?`, preserving the exact raw output and generated needs information. It must remain diagnostic-only and cannot count as accepted proof. That follow-up would require its own approval; no retry or second run was made here.

### Phase result and boundary

- `GridDimensions::is_valid`: selected `.dev` trial passed (cold and repeated).
- `Coordinate::is_in_bounds` with the iff contract: selected `.dev` trial passed (cold and repeated).
- `flat_index`: selected `.dev` trial passed (cold and repeated); the previously open proof field no longer fails in this trial.
- Full Grid theorem build, Grid constructor/read/mutation proof obligations, and Grid runtime tests: **not run / not established**.
- Rattle compiler artifact integrity: preserved and matched on every trial.
- Grid constructor work is the next phase gate and awaits user approval.
