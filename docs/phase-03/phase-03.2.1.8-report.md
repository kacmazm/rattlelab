# Phase 03.2.1.8 — Coordinate Contracts and Grid Invariant

## Scope and status

Read `AGENTS.md`, `docs/rattle-development-guide.md`, the Phase 03.2.1.7 report, and the complete sanitized `.dev` diagnostics from run `51005340168`. This is a local preparation only. No compiler bootstrap, workflow edit, commit, push, dispatch, BFS implementation, or runtime change was made.

The supported type-invariant mechanism was found in the pinned Rattle guide and working upstream source: a struct `ghost` field is an invariant; construction and mutation owe generated proof goals, while code holding a value of the type may assume the invariant. Based on that evidence, the Grid now declares a ghost invariant for dimension validity and storage length. `flat_index` now states its exact success value, invalid-dimension and invalid-coordinate `None` behavior, and valid-input success behavior, in addition to its existing upper-bound guarantee.

These are strengthened contracts, not verified guarantees yet. Their new generated needs fields have not been obtained from the compiler. Historical Coordinate verification applies only to the original source revision and does not cover these changes.

## Pinned upstream invariant mechanism

- `docs/GUIDE.md:112-143` describes a struct `ghost` field as a type invariant: code that constructs or modifies the type must prove it; code with a value may assume it. Its `Even` example uses `ghost even: { ... }` and a constructor.
- `docs/REFERENCE.md:212-235` gives the same rule and syntax.
- `tests/programs/set/tree/src/lib.rt:10-14,28-41` defines `Tree` ghost invariants `smaller` and `larger`. Its `Tree::new` and `Tree::insert` methods are backed by `invariant_of-result` and `invariant_of-self` needs answers in `tests/programs/set/tree/proofs/Lib.antt:29-50`. This is a direct example of constructor establishment and mutation preservation.
- `tests/programs/by_hand/slots/src/lib.rt:12-16` defines an owned collection invariant `packed`; `tests/programs/by_hand/slots/proofs/Lib.antt:37-64` proves it for `push` and `pop` using old invariant facts and list update lemmas. This confirms preservation is a generated theorem obligation, not an implicit runtime precondition.
- Upstream verification of invariants is under the ordinary theorem/proof pipeline; no type-invariant syntax is being invented here.

## Prepared source changes

### `flat_index` contract

The existing guarantee remains unchanged:

```rattle
(index : ℕ) → result ≡ Some index
→ index < specs.CellCount dimensions.width dimensions.height
```

Four guarantees were added:

1. `Some index` implies `index ≡ row * width + col`.
2. Invalid dimensions imply `None`.
3. An out-of-bounds coordinate implies `None`.
4. Valid dimensions and an in-bounds coordinate imply `Some (row * width + col)`.

The fourth condition deliberately includes `DimensionsValid`: `flat_index` rejects dimensions over 256 even when an individual coordinate is within those dimensions. Omitting that premise would make the contract false for the existing implementation. The body and coordinate integer types were not changed.

Expected generated proof work: the `flat_index` proof record must show that the u16-to-u32 casts preserve the corresponding natural values, arithmetic does not overflow, the success path's result equals the mathematical row-major expression, and each early-return branch satisfies the new invalid-input postconditions. Existing accepted `returns`, `returns-then-not-is_in_bounds`, casts, and overflow fields still need to be checked against the new generated needs type. The proof record currently does not include compiler-generated names for the added clauses; no guessed names were added.

### Grid invariant

`Grid` now has the pinned-supported form:

```rattle
ghost valid: {
    specs.DimensionsValid dimensions.width dimensions.height
    × specs.StorageLengthMatches dimensions.width dimensions.height occupied
}
```

This means every extant `Grid` carries both facts. `Grid::new` must establish them in the `Some(Grid { ... })` branch. On `None`, no Grid value exists. Read-only methods receive the invariant with `self.now`; mutable methods receive the old invariant and must re-establish it for the new value. `set_obstacle`'s existing guarantees that dimensions and vector length remain unchanged support preservation, while the Vec mutable-slice model and `length-set` are the relevant upstream facts for an indexed update.

No new method precondition was added. The invariant follows the value through its type lifecycle, rather than asking each caller to provide `DimensionsValid` or `StorageLengthMatches` independently. The five existing predicates remain intact: `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, and `StorageUnchanged`.

Expected generated work: a constructor invariant goal; an invariant-preservation goal for `set_obstacle`; and any method-specific proof goals produced by using the invariant. The exact generated names and contexts are unknown until a compiler run. Upstream uses names such as `invariant_of-result` and `invariant_of-self` (`tests/programs/set/tree/proofs/Lib.antt:29-50`), but exact Grid field names were not fabricated.

## How the strengthened facts address the seven old goals

The table summarizes the intended logical route, not checker acceptance.

| Old obligation | New facts available in principle | Proof route after generated contexts are inspected |
|---|---|---|
| `is_obstacle / returns-in-None-clause-unnamed-3`: `InBounds → CellReadMatches ... None` | `self.now.valid` gives valid dimensions; new `flat_index` postconditions give a `Some` result for valid dimensions plus `InBounds`. | Contradict the branch's `flat_index = None`, then eliminate the impossible `CellReadMatches` goal. `grind` may close this once the exact postcondition and branch facts are included; not yet demonstrated. |
| `is_obstacle / returns-then-index-len-clause-unnamed-3`: same goal on the index-versus-length `None` branch | Grid invariant provides `length occupied = width * height`; the flat index success contract provides the exact row-major index; the arithmetic helper proves this index is below cell count. Vec `has_elements` equates its slice list and owned list. | Derive `index < length occupied`; contradict the branch's `length ≤ index`. Use the slice/Vec model equality to connect the generated element lookup. Requires explicit use of the arithmetic lemma if the tactic does not discover it. |
| `is_obstacle / returns`: `Some blocked → InBounds` | `self.now.valid` and the new successful `flat_index` contract pair success with valid dimensions and in-bounds coordinates. | Eliminate the `None` branches and use successful `flat_index` evidence to recover `InBounds`. Confirm actual generated call-result facts first. |
| `is_obstacle / returns-clause-unnamed-2`: `¬InBounds → result=None` | New `flat_index` invalid-coordinate postcondition. | Rewrite from invalid coordinate to `flat_index=None`, then follow the early return. The invariant also excludes invalid Grid dimensions as a source of ambiguity. |
| `is_obstacle / returns-clause-unnamed-3`: `InBounds → CellReadMatches ... result` | Grid storage-length invariant, exact `flat_index` success value, and Vec `has_elements` equality. | Prove `index < length`, then compose `get_elem?`'s generated `element-value` equation with the model equality and index equality. Pinned `get_elem?`, `at_bound`, and equality-composition patterns support this route. |
| `set_obstacle / returns`: `¬InBounds → result=false` | New `flat_index` invalid-coordinate postcondition. | Invalid coordinates force the first `None` return, contradicting a `true` result. No new method precondition is required. |
| `set_obstacle / returns-clause-unnamed-4`: `result=true → CellUpdated ...` | Successful `flat_index` gives exact row-major index; the Grid invariant gives valid dimensions and storage length; the generated mutable-slice context provides `newSlice = set oldSlice index blocked`, with Vec `has_elements` connecting list models. | Rewrite the generated index to the contract index, transport the slice set equality to the owned Vec model, and use `CellUpdated`'s definition. `length-set` confirms storage length is preserved. |

The compiler must confirm that the new invariant facts are actually present at the corresponding `needs` fields and that the current `flat_index` `Some`/`None` postconditions are available at call sites. The seven prior `.dev` diagnostics are not treated as solved just because a source-level route is now available.

## Arithmetic correction retained

The Phase 03.2.1.7 `expanded_row` correction is retained. It composes pinned `add-mul` with `one-mul` lifted under addition. It remains unverified.

## Remaining technical uncertainty

1. The stronger `flat_index` contracts add theorem obligations; existing proof names may not cover the new generated fields. Only exact compiler output can establish the needs record shape.
2. Constructor proof of `DimensionsValid` and `StorageLengthMatches` relies on the `is_valid` result guarantee, the `vec![false; cell_count]` model/length contract, and the u32-to-`usize` constraints. All must be visible in the generated context and discharged without new assumptions.
3. `set_obstacle` invariant preservation needs the exact generated field structure and transport between mutable-slice `set` and Vec's owned list. Upstream Vec `DerefSlice.has_elements` is identity (`library/third_party/rust/alloc/src/vec.rt:439-446`); the exact proof composition remains to be checked.
4. The new exact-index result is a natural-number contract over runtime u16 values and u32 calculation. Existing cast/overflow proof evidence for the old Coordinate revision is not evidence for this stronger result.
5. No runtime tests were run and no remote validation was authorized in this task.

## Checks

`git diff --check` passed. `bash scripts/test-grid-evidence.sh` passed all positive and negative evidence cases (BEP success forms, failed build/action, missing theorem/test evidence, changed hashes, contradictory/malformed/missing BEP). No Rattle compiler, Bazel theorem target, runtime test target, or workflow ran. These checks do not establish contract validity or theorem acceptance.
