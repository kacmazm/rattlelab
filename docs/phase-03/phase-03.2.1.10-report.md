# Phase 03.2.1.10 — Dimension Validity Contract Completeness

## Scope and result

Reviewed `AGENTS.md`, the Rattle development guide, the Phase 03.2.1.8 report (which contains the Phase 03.2.1.9 trial record), and both cold/repeated diagnostics from run `51016105255`.

The root cause is established at the contract level: the old `GridDimensions::is_valid` contract only said `result == true → DimensionsValid`. It allowed `result == false` even for dimensions that satisfy `DimensionsValid`. The checker’s counterexample therefore remained possible under the old contract and blocked the stronger `flat_index` success guarantee. The runtime body already computes the same four predicates as `DimensionsValid`; the defect is missing logical contract direction, not runtime behavior.

Locally strengthened `GridDimensions::is_valid` to an equivalence. The existing proof record remains `returns = λ known. grind`; the single `ensures` clause still creates the same `returns` field, so no additional generated proof field is indicated by the source or pinned naming rules. This was an **unverified local change** when prepared. Its later controlled validation is recorded below; no theorem is marked verified based on that failed `.dev` run.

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

Before the controlled run, `git diff --check` and the existing `scripts/test-grid-evidence.sh` regression suite passed. These checks validate patch whitespace and evidence-validator behavior only; they do not check Rattle contracts or proofs. The actual remote `.dev` outcome follows above.

Before run 51022018736, it was uncertain whether `grind` would prove the strengthened `is_valid` equivalence and whether it would make the `flat_index` field pass. The actual `.dev` outcome is recorded below; the full Grid validation remains a distinct later acceptance gate.

## Controlled focused validation — run 51022018736

The approved change was committed and pushed as `baf2c8301aaed2d9a4b8b277f0f45141a74e3be3`. The single `.dev` workflow run targeted `coordinate-impl-GridDimensions-is_valid` and `coordinate-flat_index`, cold and repeated. The run completed failed in 2m25s. No full Grid validation or runtime tests ran.

| Selector | Cold (exit) | Repeated (exit) | Checker outcome |
|---|---:|---:|---|
| `coordinate-impl-GridDimensions-is_valid` | 85.255s (1) | 0.739s (1) | Overall trial failed at a `flat_index` proof field; no diagnostic points at the `is_valid` `returns` field. Its proof is therefore **not independently established as accepted** by this run. |
| `coordinate-flat_index` | 1.487s (1) | 0.665s (1) | Seven fields had no diagnostics; `returns-then-not-is_in_bounds-clause-unnamed-5` was rejected with the goal below. |

Both calls for both selectors emitted the same diagnostic:

```text
error: change the statement, or bring in a hypothesis that rules out the values shown — `grind`: the goal does not follow.
  --> tests/rattlelab/grid/proofs/Lib.antt:32:61
   |
32 |   returns-then-not-is_in_bounds-clause-unnamed-5 = λ known. grind;
   |                                                             ^^^^^
      The hypotheses hold, and the goal fails, where it asks for `option-Option-make-None {𝓁} ℕ ≡ some (known.args.coordinate.row * known.args.dimensions.width + known.args.coordinate.col)`
      at `known.args.dimensions.width` = `1`, `known.args.coordinate.row` = `0`, `known.args.coordinate.col` = `0`, `known.args.dimensions.height` = `1`, `known.is_valid.result` = `true`
      (to paste this, add: from Rattle.core.contracts use option-Option-make-None; from RattleGenerated.Prelude use true; from std.Option use some)

found 1 error
```

The full `known` hypothesis list is still omitted. The concrete value `is_valid.result=true` shows the strengthened dimension contract removed the prior false-result counterexample. With valid `1×1` dimensions and an in-bounds `(0,0)` coordinate, the function can still return `None` in the checker’s model only through the remaining `is_in_bounds` guard being false. The current contract for `Coordinate::is_in_bounds` states only `result == true → InBounds` and permits false for an in-bounds coordinate. This is now a concrete contract-completeness issue indicated by the failing proof context and control flow. The likely next correction is the corresponding biconditional, but it is not applied in this phase and needs its own review/approval.

The compiler did not report an error against `GridDimensions::is_valid`'s proof field, but because both `.dev` commands exit 1 on the flat-index error, this run does not independently establish acceptance of the strengthened `is_valid` contract. The flat-index result remains rejected as above. No source was changed after this run.

Compiler preservation checks passed: archive SHA-256 `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 before and after every trial `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Dependency preparation exited 0 in 31.440s. Runner resource samples: 4 vCPU, peak CPU 99.65%, peak memory 5,156,864,000 bytes, minimum available RAM 11,603,456,000 bytes, swap 3 GiB with zero sampled use, minimum available disk 85,978,468,352 bytes. Sanitized artifacts are preserved in ignored `research/artifacts/grid-dev-51022018736/`.

The `.dev` run did not establish full theorem acceptance or any Grid property. It did not change the Grid constructor, Grid ghost invariant, semantic predicates, runtime tests, or full Grid workflow. The Phase 03.2.1.10 contract change is not yet compiler-verified; no retry was made.
