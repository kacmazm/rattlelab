# Phase 03.2.1.8 — Coordinate Contracts and Grid Invariant

## Scope and result

The prepared changes were committed as `438b25f0734a7ac9e53fc86e9acb95e662c325da` and pushed to `main`. Exactly one manual Grid `.dev` run was started: [51011141190](https://github.com/kacmazm/rattlelab/actions/runs/51011141190). It finished failed in 2m47s. No compiler bootstrap, full Grid validation, runtime test, retry, or BFS implementation occurred.

The supported type-invariant mechanism was found in the pinned Rattle guide and working upstream source: a struct `ghost` field is an invariant; construction and mutation owe generated proof goals, while code holding a value of the type may assume the invariant. Based on that evidence, the Grid now declares a ghost invariant for dimension validity and storage length. `flat_index` now states its exact success value, invalid-dimension and invalid-coordinate `None` behavior, and valid-input success behavior, in addition to its existing upper-bound guarantee.

The workflow did not reach the new `flat_index` or Grid invariant goals. All eight `.dev` calls stopped while elaborating the existing `coordinate-flat_index` proof record because it omitted eight newly generated fields. The seven previous Grid goals were consequently not emitted again; they were **not shown solved**. Historical Coordinate verification applies only to its original source revision and does not cover these changed contracts.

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

Run 51011141190 reported the following exact missing fields for `needs.coordinate-flat_index-needs`:

```text
returns-then-not-is_in_bounds-clause-unnamed-2
returns-then-not-is_in_bounds-clause-unnamed-3
returns-then-not-is_in_bounds-clause-unnamed-4
returns-then-not-is_in_bounds-clause-unnamed-5
returns-clause-unnamed-2
returns-clause-unnamed-3
returns-clause-unnamed-4
returns-clause-unnamed-5
```

The diagnostic supplied names only, with no expected types or `known` contexts. Therefore it does not identify which added clause/branch corresponds to each suffix. The compiler did not print goals for them because the record was rejected as incomplete. Do not assign goal meanings based on the suffix alone. The existing six accepted Coordinate fields did not appear as missing; however this run provides no successful verdict for any current `flat_index` field. The complete sanitized diagnostics are preserved locally at `research/artifacts/grid-dev-51011141190/rattlelab-grid-dev-51011141190/`.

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

Expected generated work: a constructor invariant goal; an invariant-preservation goal for `set_obstacle`; and any method-specific proof goals produced by using the invariant. None were emitted in run 51011141190 because the Coordinate needs record failed first. Exact Grid field names and contexts remain unknown; upstream examples do not justify guessing them.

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

The compiler must confirm that the new invariant facts are present at corresponding `needs` fields and that the current `flat_index` postconditions are available at call sites. The seven prior `.dev` diagnostics were not re-emitted, but none is considered solved because the build stopped earlier.

## Arithmetic correction retained

The Phase 03.2.1.7 `expanded_row` correction is retained. It composes pinned `add-mul` with `one-mul` lifted under addition. It remains unverified.

## Actual run 51011141190

- Source commit: `438b25f0734a7ac9e53fc86e9acb95e662c325da`; upstream: `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel: 9.3.1.
- Public repository and private compiler-vault retrieval succeeded. Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. Compiler hash matched before and after every call: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.
- Dependency preparation passed in 39.693s. All eight invocations exited 1:

| Selector | Cold seconds / exit | Repeated seconds / exit | Selector outcome |
|---|---:|---:|---|
| `grid-impl-Grid-is_obstacle` | 91.201 / 1 | 0.787 / 1 | Function goal was not reached; Coordinate record failed first |
| `grid-impl-Grid-set_obstacle` | 1.637 / 1 | 0.721 / 1 | Function goal was not reached; Coordinate record failed first |
| `coordinate-flat_index` | 1.494 / 1 | 0.712 / 1 | Intended function's proof record was read, but its eight missing fields stopped trial evaluation |
| `grid-impl-Grid-new` | 1.522 / 1 | 0.634 / 1 | Constructor goal was not reached; Coordinate record failed first |

- Thus the selector spellings were accepted by the command line, but run evidence does not confirm function selection for `is_obstacle`, `set_obstacle`, or `Grid::new`. The flat-index record was reached and rejected as incomplete; its proof obligations were not evaluated.
- `expanded_row`'s previous type-mismatch text did not recur. Since all calls failed before completing the proof record, this is not a verified theorem result.
- The old seven Grid goals (`is_obstacle` five, `set_obstacle` two) were not printed in this run; they were blocked by the missing Coordinate fields, not shown discharged. Grid constructor/invariant goals were also not printed.
- Runner: 4 vCPU; 31 resource samples at 5-second intervals; peak CPU 99.5% (3.98 vCPU equivalents); peak memory 5,010,567,168 bytes; minimum available memory 11,453,702,144 bytes; swap 3 GiB total and zero peak use; minimum available disk 89,401,217,024 bytes. Setup plus execution measured 155 seconds; job duration was 2m47s.
- No Rattle theorem verdict or runtime tests were produced. The workflow uploaded sanitized diagnostics and all trial/BEP records.

## Local follow-up: complete only the `flat_index` proof record

The eight missing field names above were copied verbatim into `coordinate-flat_index`'s proof record. Each field currently uses `λ known. grind`, matching the exact shape of the six fields accepted for the original Coordinate revision in runs `50808617775`/`50815348646`. No meaning was assigned to a field based on its suffix, and no contract, function body, Grid proof, invariant, or test was changed in this follow-up.

This is a **local, unverified proof attempt**. The prior accepted run proves only that `grind` discharged the six then-generated fields under the earlier contract. It does not prove these eight new goals. Their exact expected types and `known` contexts were not present in run `51011141190`, so it is not possible to justify stronger field-specific proof terms from that output alone. The next focused compiler diagnostic must establish whether these `grind` terms type-check and, if not, expose the actual goal contexts. No workflow was started for this local change.

## Controlled `flat_index` proof trial — run 51016105255

The completed record was committed in `9de4030925d20fa4db71b2b6274dfe1dcf90a760`. The `.dev` workflow was narrowed to one selector, `coordinate-flat_index`, with cold and repeated trials. The run completed failed after 2m43s. It did not invoke the full Grid validation workflow, runtime tests, or another selector.

The cold trial failed after 92.642s; the repeated trial failed after 0.778s. Both emitted the same single checker error at `proofs/Lib.antt:32:61`, on `returns-then-not-is_in_bounds-clause-unnamed-5`. The other seven new fields were **accepted by this `.dev` trial**: the checker reported one error, and the only reported failing term was that field. This is focused trial evidence, not full theorem/build acceptance.

Exact diagnostic:

```text
error: change the statement, or bring in a hypothesis that rules out the values shown — `grind`: the goal does not follow.
  --> tests/rattlelab/grid/proofs/Lib.antt:32:61
   |
32 |   returns-then-not-is_in_bounds-clause-unnamed-5 = λ known. grind;
   |                                                             ^^^^^
      The hypotheses hold, and the goal fails, where it asks for `option-Option-make-None {𝓁} ℕ ≡ some (known.args.coordinate.row * known.args.dimensions.width + known.args.coordinate.col)`
      at `known.args.dimensions.width` = `1`, `known.args.coordinate.row` = `0`, `known.args.coordinate.col` = `0`, `known.args.dimensions.height` = `1`, `known.is_valid.result` = `false`
      (to paste this, add: from Rattle.core.contracts use option-Option-make-None; from RattleGenerated.Prelude use false; from std.Option use some)

found 1 error
```

This gives the exact goal type and a concrete counterexample valuation, but **not the full `known` hypothesis list or expected type of the proof-record field**. The checker only says the hypotheses hold. Do not manufacture the missing context. The target says `None ≡ Some (row * width + col)` under width=1, row=0, col=0, height=1, with `is_valid.result=false`; that is a genuine failed obligation for the current contract as exposed by the checker. It is not fixable by merely renaming the field or asserting the desired result.

No mathematical meaning was inferred from the suffix. Its meaning is stated only from the emitted goal. The failing branch is consistent with the current one-way `GridDimensions::is_valid` postcondition (`result=true → DimensionsValid`), which does not give the reverse fact needed to rule out `result=false` for the concrete valid dimensions. This is a likely contract-evidence gap, not a proven root cause: the next source-level investigation must inspect exact generated `known` hypotheses or establish a supported equivalence guarantee. No contract was changed in this trial.

| New field | Focused `.dev` outcome |
|---|---|
| `returns-then-not-is_in_bounds-clause-unnamed-2` | Accepted |
| `returns-then-not-is_in_bounds-clause-unnamed-3` | Accepted |
| `returns-then-not-is_in_bounds-clause-unnamed-4` | Accepted |
| `returns-then-not-is_in_bounds-clause-unnamed-5` | **Rejected** — exact diagnostic above |
| `returns-clause-unnamed-2` | Accepted |
| `returns-clause-unnamed-3` | Accepted |
| `returns-clause-unnamed-4` | Accepted |
| `returns-clause-unnamed-5` | Accepted |

Compiler integrity: vault archive SHA-256 `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 before and after both trials `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Dependency preparation exited 0 in 43.516s. The cold and repeated `.dev` invocations each exited 1. Resource sampling recorded 4 vCPU, peak CPU 99.7%, peak memory 5,118,054,400 bytes, minimum available RAM 11,641,229,312 bytes, 3 GiB swap with zero sampled use, and minimum available disk 85,980,962,816 bytes. Full sanitized artifact is preserved under ignored `research/artifacts/grid-dev-51016105255/`.

The `.dev` failure leaves `flat_index` not fully accepted. No source beyond the `flat_index` proof record was changed; contracts, Grid invariant, runtime tests, other Grid proof records, and full Grid workflow remain untouched. The next work should investigate the `is_valid` logical contract evidence for the single concrete failed goal before another validation is authorized.

### Mathematical context not emitted

The compiler reported no exact expected goal types or hypotheses for the eight new fields. It only reported the `needs` record name and missing field identifiers above. Likewise, the `Grid::new` invariant field and `set_obstacle` preservation field contexts were not reached. The previous seven Grid goals had exact contexts in run 51005340168 (documented in Phase 03.2.1.7), but those contexts predate the new contracts and invariant and must not be reused as if current.

## Remaining technical uncertainty

1. The stronger `flat_index` contracts add theorem obligations; existing proof names may not cover the new generated fields. Only exact compiler output can establish the needs record shape.
2. Constructor proof of `DimensionsValid` and `StorageLengthMatches` relies on the `is_valid` result guarantee, the `vec![false; cell_count]` model/length contract, and the u32-to-`usize` constraints. All must be visible in the generated context and discharged without new assumptions.
3. `set_obstacle` invariant preservation needs the exact generated field structure and transport between mutable-slice `set` and Vec's owned list. Upstream Vec `DerefSlice.has_elements` is identity (`library/third_party/rust/alloc/src/vec.rt:439-446`); the exact proof composition remains to be checked.
4. The new exact-index result is a natural-number contract over runtime u16 values and u32 calculation. Existing cast/overflow proof evidence for the old Coordinate revision is not evidence for this stronger result.
5. No runtime tests were run.

## Checks

Before dispatch, `git diff --check`, YAML parsing, Bash `-n` on all eight workflow blocks, and `bash scripts/test-grid-evidence.sh` passed. The actual run confirmed vault retrieval and compiler hashes, then failed as described. The evidence-validator regression script validates evidence-format behavior only; it does not establish contract validity or theorem acceptance.
