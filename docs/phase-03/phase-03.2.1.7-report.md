# Phase 03.2.1.7 — Explicit Grid Proof Obligations

## Scope and result

Reviewed `AGENTS.md`, `docs/rattle-development-guide.md`, the Phase 03.2.1.6 report, and the complete sanitized diagnostics from `.dev` run [51005340168](https://github.com/kacmazm/rattlelab/actions/runs/51005340168). The Grid generated-needs namespace and both selectors are confirmed at name-resolution/selection level. This report addresses only the subsequent proof obligations.

One source correction is prepared in `engines/rattle/proofs/Lib.antt`: the `expanded_row` equality now explicitly composes the upstream distributivity equality with the upstream `one-mul` identity. The seven generated Grid obligations are not papered over with `grind`; the available contracts do not state enough facts to derive several requested results. In particular, the existing `flat_index` postcondition is only one-way, and `Grid` methods have no stated dimension/storage invariant. Explicit fields based on unstated facts would be guesses. No compiler run has checked the local arithmetic correction or any Grid proof.

No contracts were weakened, predicates removed, workflow edited, or BFS code started. The five semantic predicates remain unchanged.

## Arithmetic helper correction

The exact run diagnostic was:

```text
expected `(row + 1) * width ≡ row * width + width`,
but `add-mul row 1 width` has type
`(row + 1) * width ≡ row * width + 1 * width`
```

The equality is mathematically correct but its right-hand side is not definitionally the annotated one. The local correction is:

```antt
let expanded_row : (row + 1) * width ≡ row * width + width =
    add-mul row 1 width ∙ ap (λ n. row * width + n) (one-mul width) in
```

`add-mul` proves the first equality. `one-mul width` changes `1 * width` to `width`; `ap` lifts that equality through addition. This preserves the theorem statement and does not ask `omega` to solve a nonlinear identity. The imported `one-mul` is confirmed in pinned `native.Nat` usage (`library/std/proofs/Collections/HashTable/Bytes.antt:24,114`); the equality composition pattern `e₁ ∙ ap f e₂` is used throughout upstream, including `examples/chunks/proofs/Halves.antt:35,104`.

Status: source-level correction prepared; **unverified** until the pinned compiler checks it.

## Exact `is_obstacle` obligations

All five goals below are exactly as emitted in the complete `is-obstacle-cold-combined.log`; the `returns` goal's type is shown with the diagnostic's instantiated result.

| Generated field and exact goal | Available diagnostic context | Assessment and proof route |
|---|---|---|
| `returns-in-None-clause-unnamed-3`: `InBounds row col width height → CellReadMatches occupied (row * width + col) None` | `flat_index.result = None` (`in-None`) was known earlier but is marked “no longer known” at this branch. The `flat_index` contract only says `Some index → index < CellCount`. | This is not derivable from the current one-way `flat_index` contract: `InBounds` does not imply that its result is `Some`, nor that the observed `None` is impossible. Add a checked converse/result contract for valid dimensions and in-bounds coordinates, then use contradiction. Since `CellReadMatches` unfolds to `get_elem? ... ≡ None`, the contradiction must be established before list lookup. Do not claim `grind` can infer an absent function-contract direction. |
| `returns-then-index-len-clause-unnamed-3`: same `InBounds → CellReadMatches ... None` goal | At this point the checker has `index < len` for the first branch and `len ≤ index` for the `None` return branch, plus `get_elem? deref.result.now index = Some value`. The diagnostic marks the earlier `if-index-len` fact “no longer known” across the branch. | The local branch condition proves an out-of-range return, but connecting it to the `Grid` storage model needs the vector length/model equality and a Grid storage-length invariant. If `index` is the flat row-major value, `StorageLengthMatches` plus bounds yields `index < len`; that property is not present in the current `is_obstacle` context. Establish it through a sound constructor/type invariant or an explicit method precondition, and expose the Vec/slice model equality from `has_elements`. Then the branch is contradictory. |
| `returns`: `(blocked : Bool) → result ≡ Some blocked → InBounds row col width height` | Result is `Some element-value.value`; the `flat_index` context has only `Some index → index < CellCount`. | A flat index below total cell count does not imply the original row/column are in range unless dimension validity and exact row-major identity are available. Specify `flat_index`'s success result as the exact row-major index and preserve the valid-dimensions premise. Establish that every `Grid` has valid dimensions. The current `flat_index` bound alone is insufficient. |
| `returns-clause-unnamed-2`: `¬ InBounds row col width height → result ≡ None` | Result is `Some element-value.value`. The concrete control flow returns `None` when `flat_index` returns `None`; no `flat_index` contract currently states that an out-of-bounds coordinate returns `None`. | Add an explicit `¬ InBounds → result = None` guarantee to `flat_index` (also account for invalid dimensions), prove it against its implementation, then use it to contradict the observed `Some`. The property is currently implementation-obvious but not exported as a contract to this caller. |
| `returns-clause-unnamed-3`: `InBounds row col width height → CellReadMatches occupied (row * width + col) result` | `get_elem? deref.result.now index = Some value`; Vec `has_elements` is the identity equality between its owned list model and dereferenced slice model. | Needs (1) the exact `flat_index` success value, (2) valid Grid dimensions and storage length, (3) conversion between the Vec model and dereferenced slice model, and (4) the path equality from the runtime index to `row * width + col`. The upstream Vec model identity supports step 3; the Grid proof context lacks steps 1–2. Prove those contractual facts first, then compose equality with `ap (get_elem? occupied)` as in upstream list proof examples. |

### Relevant pinned upstream support

- `library/third_party/rust/alloc/src/vec.rt:61-69` gives `Vec` the ghost `Value = List T`; lines 439-446 define `DerefSlice.has_elements` as `elements ≡ own`. Thus `deref.result.now` and the vector's owned list can be related by the generated `has_elements` fact, without appending `.now` to an already projected list.
- `library/core/src/ops/index.rt:7-25` defines `Index.index_gives` and `IndexMut.index_mut_gives`. These are generic ghost relations whose defaults are `⊤`; they do not by themselves prove row/column semantics. Vec's actual slice indexing adds the `get_elem?` fact present in this run's generated context.
- `library/core/specs/Lemmas/Unsafe/Elements.antt:27-31` (`at_bound`) derives index bounds from a successful `get_elem?`; lines 43-53 give `at_set_same` and `at_set_other` with their exact premises/results.
- `library/alloc/specs/Lemmas/Rules.antt:13,97` confirms `get_elem?-eq-none`, `set_again`, and related List lemmas are the intended explicit list proof tools. `library/alloc/proofs/Vec/Slots.antt:73-78` demonstrates explicit `at_set_other` for unchanged non-target elements.
- The Grid contract definitions are in `engines/rattle/specs/Lib.antt:17-36`; its implementation is in `engines/rattle/src/grid.rt:44-64`.

## Exact `set_obstacle` obligations

| Generated field and exact goal | Available diagnostic context | Assessment and proof route |
|---|---|---|
| `returns`: `¬ InBounds row col old.width old.height → result ≡ false`, instantiated with `result = true` | `flat_index.result = None` is known early but is marked “no longer known” after the relevant branch. For a successful branch, the diagnostic includes `flat_index.result = Some index`, `index < CellCount`, mutable-index range checks, and final `result = true`. | The successful outcome is unreachable for out-of-bounds input, but the caller cannot derive that from the current one-way `flat_index` contract. Add and verify the invalid-coordinate-to-None guarantee for `flat_index`; then branch analysis contradicts `Some index`/`true`. `omega` is appropriate only for the linear bounds facts after the functional implication is supplied. |
| `returns-clause-unnamed-4`: `result ≡ true → CellUpdated old.occupied new.occupied (row * old.width + col) blocked`, with `result = true` | Generated context gives `index < length old`, `get_elem? deref_mut.result.old index = Some oldValue`, `deref_mut.result.new ≡ set deref_mut.result.old index blocked`, `length newSlice = length oldSlice`, and returned `self.new.occupied = borrow-deref_mut.new`. Vec `DerefSlice.has_elements` is identity on owned/list models. | The mutation evidence is present. The missing semantic bridge is `index ≡ row * width + col`; current `flat_index` does not specify its successful value. Add that exact result contract and prove it in `flat_index`; then rewrite the generated set equation by the index equality and use `CellUpdated`'s definition. Use the Vec/slice identity relation to connect the slice's `set` result to the new Vec model. A blanket `grind` answer cannot substitute for these missing hypotheses. |

### Invalid dimensions and `Grid` representation

`flat_index` returns `None` both when dimensions fail `is_valid()` and when the coordinate is out of bounds. A method-level `InBounds` fact alone cannot rule out the invalid-dimension case: dimensions larger than 256 can still contain a coordinate that satisfies `InBounds`. `Grid::new` only exposes `StorageLengthMatches` and `AllWalkable` on success, not `DimensionsValid`; `Grid` also has no visible type invariant. Therefore, blindly adding only an in-bounds converse to `flat_index` would be false for invalid dimensions.

Before explicit per-field answers can be sound, the next local design decision must be to expose valid dimensions and storage length for every constructed `Grid`, and to specify `flat_index` in both directions with the valid-dimension condition made explicit. Candidate options are constructor postconditions plus method preconditions, or an upstream-supported type invariant if the pinned language has one. The source audit found no evidence for a general struct invariant syntax; do not invent one. A constructor-plus-precondition design is supported by ordinary `requires`/`ensures` conventions, but it changes method proof obligations and must be reviewed for call sites/tests. These contract changes were not made in this task because their exact interface is not yet approved and their generated proof fields have not been inspected.

## Tactic and proof-record conclusion

Run 51005340168 used the file-level `auto` default but emitted the seven obligations above. `auto` therefore did not discharge them. No diagnostic establishes that `grind`, `grind_qf`, or `omega` alone can solve a goal whose necessary implication/model equality is absent. Upstream conventions confirm explicit needs-record fields and explicit list lemmas, but do not justify fabricating fields from assumptions unavailable in the generated context. Once contracts expose the missing facts, the generated field names from this run can be filled with small proofs, using `omega` for linear bounds and `at_set_same`/other List lemmas for the list update semantics. This is a proof plan, not an accepted proof.

## Checks and status

- `git diff --check`: passed.
- `bash scripts/test-grid-evidence.sh`: passed all positive and negative cases, including SUCCESS, numeric zero, failed build/action, missing theorem/test evidence, changed hash, contradictory/malformed/missing BEP.
- No Rattle compiler or AnTT theorem command was run locally.
- No workflow was edited, committed, pushed, dispatched, or retried.
- Runtime tests were not run in the source experiment; the `.dev` target is diagnostic only.
- The exact compiler-generated goals remain **unresolved/unverified**. No theorem or property is newly marked verified.

Recommended next step: review a narrowly scoped contract proposal that (a) carries `DimensionsValid` and `StorageLengthMatches` from successful construction into Grid method proofs and (b) states the exact result behavior of `flat_index`. Only after its generated obligations are understood should explicit method proof fields be added and remote validation considered.
