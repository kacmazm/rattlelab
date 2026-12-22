# Phase 03.2.1.10 — Dimension Validity Contract Completeness

## Scope and result

Reviewed `AGENTS.md`, the Rattle development guide, the Phase 03.2.1.8 report (which contains the Phase 03.2.1.9 trial record), and both cold/repeated diagnostics from run `51016105255`.

The root cause is established at the contract level: the old `GridDimensions::is_valid` contract only said `result == true → DimensionsValid`. It allowed `result == false` even for dimensions that satisfy `DimensionsValid`. The checker’s counterexample therefore remained possible under the old contract and blocked the stronger `flat_index` success guarantee. The runtime body already computes the same four predicates as `DimensionsValid`; the defect is missing logical contract direction, not runtime behavior.

Locally strengthened `GridDimensions::is_valid` to an equivalence. The existing proof record remains `returns = λ known. grind`; the single `ensures` clause still creates the same `returns` field, so no additional generated proof field is indicated by the source or pinned naming rules. This is an **unverified local change**. No workflow ran, and no theorem is newly marked verified.

## Evidence and exact failed goal

Run `51016105255` reported one checker failure in the selected `coordinate-flat_index` trial:

```text
error: change the statement, or bring in a hypothesis that rules out the values shown — `grind`: the goal does not follow.
  --> tests/rattlelab/grid/proofs/Lib.antt:32:61
   |
32 |   returns-then-not-is_in_bounds-clause-unnamed-5 = λ known. grind;
   |                                                             ^^^^^
      The hypotheses hold, and the goal fails, where it asks for `option-Option-make-None {𝓁} ℕ ≡ some (known.args.coordinate.row * known.args.dimensions.width + known.args.coordinate.col)`
      at `known.args.dimensions.width` = `1`, `known.args.coordinate.row` = `0`, `known.args.coordinate.col` = `0`, `known.args.dimensions.height` = `1`, `known.is_valid.result` = `false`
```

The exact proposition is a contradiction between the implementation branch result (`None`) and the strengthened `flat_index` contract’s expected result (`Some (row * width + col)`). Here `DimensionsValid 1 1` holds, and the coordinate is in bounds. The old one-directional contract does not rule out the observed `is_valid.result=false`; that is the confirmed gap.

The compiler printed a counterexample valuation, but not the full `known` record or every hypothesis. The only safe description of omitted context is that the diagnostic says “The hypotheses hold.” The complete sanitized log is preserved at `research/artifacts/grid-dev-51016105255/rattlelab-grid-dev-51016105255/flat-index-cold-combined.log` and its repeated counterpart.

## Old and new contract

Old:

```rattle
ensures { result ≡ true → specs.DimensionsValid self.width self.height }
```

This proves only that a true runtime result implies valid dimensions. It does not entail that valid dimensions produce a true result.

Prepared correction:

```rattle
ensures { (result ≡ true) ↔ specs.DimensionsValid self.width self.height }
```

The runtime body remains unchanged:

```rattle
self.width > 0
    && self.height > 0
    && self.width <= MAX_GRID_DIMENSION
    && self.height <= MAX_GRID_DIMENSION
```

`specs.DimensionsValid` is defined as `ValidDimension width × ValidDimension height`, where `ValidDimension size = 0 < size × size ≤ 256` (`engines/rattle/specs/Lib.antt:11-15`). `MAX_GRID_DIMENSION` is 256. Thus each runtime comparison corresponds directly to one component of the mathematical predicate. The equivalence strengthens guarantees without changing the function body or runtime behavior.

## Pinned upstream syntax evidence

- The exact bidirectional boolean contract form is used in the pinned upstream at `research/upstream/rattle/library/heap/src/alloc.rt:324-329`: `is_small` specifies `(result ≡ true) ↔ specs.alloc.IsSmall size align`.
- Another direct form is `research/upstream/rattle/library/heap/src/size.rt:72-75`, where `is_natural` specifies `(result ≡ true) ↔ specs.IsNatural align`.
- The compiler’s clause naming implementation at `research/upstream/rattle/compiler/proving/statements/src/clauses.rt:245-265` names the first unnamed `ensures` as `value`; a one-clause method proof continues to use its generated `returns` needs field. The changed expression adds no second clause, so no extra needs field is expected.
- The local implementation/spec correspondence is visible in `engines/rattle/src/coordinate.rt` and `engines/rattle/specs/Lib.antt:11-15`.

The existing AnTT proof is unchanged:

```antt
pub coordinate-impl-GridDimensions-is_valid {𝓁} : needs.coordinate-impl-GridDimensions-is_valid-needs {𝓁}
coordinate-impl-GridDimensions-is_valid = record { returns = λ known. grind }
```

`grind` previously discharged the one-way `returns` obligation in prior focused Coordinate runs. That is not evidence it discharges the equivalence’s reverse direction. The changed `returns` goal must be mechanically checked.

## `Coordinate::is_in_bounds` review

Its existing contract says `result == true → InBounds`. No diagnostic in run `51016105255` exhibited `is_in_bounds.result == false` under an in-bounds coordinate; the printed counterexample specifically identified `is_valid.result == false`. Its one-way contract also supplies the contrapositive needed to connect an out-of-bounds predicate to a false result. There is therefore no concrete evidence from this failure requiring an `is_in_bounds` change, and it remains unchanged. Whether its converse is needed by other `flat_index` obligations remains a separate, unproven question.

## Preserved state and scope

- The eight `flat_index` fields and all seven accepted `.dev` terms are unchanged.
- The failed field remains `returns-then-not-is_in_bounds-clause-unnamed-5`; this revision changes only the `is_valid` contract and preserves the failed field’s current `grind` term for a future controlled check.
- `flat_index` guarantees and implementation are unchanged.
- Grid ghost invariant, all five semantic predicates, Grid methods, runtime tests, Grid proofs, workflows, and the accepted historical Coordinate results are unchanged.
- No compiler, Bazel target, runtime test, full Grid validation, or workflow was run. No commit or push was made.

## Local checks and remaining uncertainty

`git diff --check` and the existing `scripts/test-grid-evidence.sh` regression suite passed. These checks validate patch whitespace and evidence-validator behavior only; they do not check Rattle contracts or proofs. The Rattle compiler runs on the Linux workflow environment and was not invoked here.

Remaining uncertainty: whether `grind` proves the strengthened `is_valid` equivalence in the generated `returns` goal, and whether the stronger summary makes the preserved `flat_index` field pass. The exact full `known` context for the prior counterexample is not in the diagnostic. A separately approved focused `.dev` validation is needed to establish compiler acceptance; full Grid validation remains a distinct later acceptance gate.
