# Phase 03.2.1.12 — Grid Constructor and Ghost Invariant

## Scope

Reviewed `AGENTS.md`, `docs/rattle-development-guide.md`, the Phase 03.2.1.11 contract audit, the exact sanitized evidence for successful focused `.dev` run [51026088057](https://github.com/kacmazm/rattlelab/actions/runs/51026088057), the current Grid source/spec/proof, and relevant constructor, Option, Vec and invariant examples in pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

`Grid::new`'s contract and proof entry were changed locally. The existing manually triggered `.dev` workflow was narrowed to cold and repeated trials for the single `grid-impl-Grid-new` selector. Runtime code, `is_obstacle`, `set_obstacle`, all five semantic predicates, runtime tests, and the full Grid validation workflow remain unchanged. No compiler bootstrap or workflow dispatch was performed.

## Prior validation evidence

Run `51026088057` passed cold and repeated selected `.dev` trials for `GridDimensions::is_valid`, `Coordinate::is_in_bounds`, and `flat_index`; details and compiler hashes are recorded in the Phase 03.2.1.11 report. That run did not select or check `Grid::new`, and does not establish any constructor or Grid invariant proof.

## Constructor contract prepared

The previous constructor postconditions only stated storage length and all-walkable facts when the result happened to be `Some`. They did not explicitly rule out `None` for valid dimensions or state that the returned Grid's dimensions match the input.

The prepared single clause uses pinned AnTT `Option` elimination syntax:

```rattle
ensures {
    elim result [
        None ↦ ¬ specs.DimensionsValid dimensions.width dimensions.height
        | Some grid ↦
            specs.DimensionsValid dimensions.width dimensions.height
            × grid.dimensions ≡ dimensions
            × specs.StorageLengthMatches dimensions.width dimensions.height grid.occupied
            × specs.AllWalkable grid.occupied
    ]
}
```

This gives branch-complete semantics: a `None` result entails invalid dimensions; a `Some grid` result entails valid dimensions, dimensions equality, exact storage length, and all-walkable storage. Since `Option<Grid>` has only `None` and `Some`, valid dimensions rule out the `None` branch and therefore imply a returned `Some grid` (assuming the call returns). The constructor body still explicitly returns `None` when `is_valid` is false and constructs the same Grid otherwise.

The `Some` branch contains both parts of the existing ghost invariant:

```text
DimensionsValid dimensions.width dimensions.height
× StorageLengthMatches dimensions.width dimensions.height grid.occupied
```

It also states the public initial-state semantics. No new precondition was added, and no existing guarantee was removed.

## Proof entry and generated fields

Added the constructor proof entry using the established current crate namespace and function naming:

```antt
pub grid-impl-Grid-new {𝓁} : needs.grid-impl-Grid-new-needs {𝓁}
grid-impl-Grid-new = record {
  invariant_of-result = λ known. record { valid = ? };
  returns = λ known. ?;
}
```

`invariant_of-result` is the pinned upstream constructor-invariant field convention; `returns` is the field for the one `ensures` clause. The nested `valid` name follows the Grid ghost field name. The question-mark holes are deliberate diagnostics, not admitted proofs: no term is claimed checked. The exact expected types and `known` facts for these two fields have not been emitted for this source revision; a focused `.dev` run must confirm their shape. If the compiler reports different names or nested record structure, use its output and update the guide before proposing proof terms.

The final proof should not simply reuse `grind` without inspecting the hole context. Expected proof ingredients are:

1. In the `None` branch, use the false branch of `dimensions.is_valid` plus its now checked iff contract to establish `¬ DimensionsValid`.
2. In the `Some` branch, use the true branch's `is_valid` postcondition for the dimension invariant. The Grid literal stores the input `dimensions`, so the returned-dimensions clause should be reflexive after unfolding the result projection.
3. Connect `vec![false; cell_count as usize]` with the Vec model. Pinned `Vec::from_elem`/literal contracts expose exact replication and length (`library/alloc/src/vec.rt:780-790`, `library/alloc/src/vec/literal.rt:8-38`). `Vec`'s ownership model is `List T` (`library/third_party/rust/alloc/src/vec.rt:65-70`), and Vec specs re-export the native List `replicate` (`library/alloc/specs/Vec.antt:39-43`).
4. Derive storage length equals `width × height` from the vector length fact and the product used to compute `cell_count`. Derive `AllWalkable` by rewriting the occupancy model to `replicate cell_count false`, then use `length-replicate` to match `replicate (length cells) false` (`library/core/proofs/Sequences/Slice/Filling.antt:10,25`; `library/core/specs/Lemmas/Lists.antt`). The exact import path and orientation must be checked in the generated needs context before use.
5. Discharge integer obligations from the `is_valid` branch: both `u16 → u32` casts preserve values; dimensions are at most 256; the product is at most 65,536 and therefore fits `u32`; conversion to `usize` fits the current x86-64 Linux target. If AnTT does not normalize these facts, prove a small arithmetic lemma from the upstream natural-number multiplication monotonicity lemmas, then compose it explicitly. Do not introduce a platform-independent claim about `usize` without checking target-width assumptions.

## Upstream evidence

- Constructor invariant establishment: pinned `tests/programs/set/tree/src/lib.rt:9-30` defines ghost fields and constructs a value; `tests/programs/set/tree/proofs/Lib.antt:27-34` provides `invariant_of-result` and `returns`. This directly supports the field convention. The Grid invariant is a single named ghost field whose value is a conjunction, so its nested proof record needs local compiler confirmation.
- A constructor with multiple invariant components: pinned `examples/zlib/blocks/proofs/Blocks.antt:63-68` supplies named fields under `invariant_of-result`.
- Case-complete `Option` contracts: pinned `library/third_party/rust/core/src/num/nonzero.rt:49` and `library/core/src/char/convert.rt:15,30,43` use `ensures { elim result [ Some ... | None ... ] }`; `library/third_party/rust/core/src/str/split.rt:179-181` uses a biconditional for None behavior.
- Repeated Vec semantics: pinned `library/alloc/src/vec.rt:783-790` gives `from_elem` exact replicated elements and length; `library/alloc/src/vec/literal.rt:12-23` specifies replicated literals; `literal.rt:38` confirms the boolean `false` specialization.
- Ghost invariant lifecycle: pinned `docs/GUIDE.md:110-143` states that constructors establish an invariant, mutations preserve it, and users of a valid value may assume it.
- Rattle's heap caveat: pinned `docs/GUIDE.md:106` explains that ordinary contracts do not rule out running out of heap; the special limit mechanism is separate. Thus the semantic `valid dimensions → Some Grid` conclusion applies when the function returns. This contract does not promise that physical allocation can never exhaust memory; existing allocation behavior is unchanged.

## Focused validation plan

After review and approval, stage only `engines/rattle/` into the pinned upstream test package and run the `.dev` target with the single selector:

```bash
bazel run //tests/rattlelab/grid:grid.dev -- --only grid-impl-Grid-new
```

Use the verified compiler from the private vault and preserve the existing archive/compiler SHA-256 checks. Capture complete stdout, stderr, BEP, generated needs files, resource samples, exact expected types, and all `known` projections. Verify the selector name from successful compiler stdout. The proof holes should cause the checker to print the precise missing constructor proof types; do not treat the expected nonzero hole result as a proof pass. The next source change should replace holes only after those contexts are understood. Cold/repeated timing may be collected within that same approved workflow, but no persistent proof cache should be used. A clean full Grid build and runtime test remain the later acceptance gate.

## Local checks and status

- `git diff --check`: passed.
- The focused `.dev` workflow YAML parsed successfully with Ruby Psych, and the local evidence test shell script passed `bash -n`.
- `bash scripts/test-grid-evidence.sh`: passed all positive and negative evidence-validator regression cases, including `SUCCESS`, numeric `0`, failed/missing theorem evidence, changed compiler hash, contradictory/malformed/missing BEP, and runtime test evidence. This checks the local evidence validator only.
- Rattle/AnTT compiler: not run for this phase.
- Constructor contract: locally prepared, compiler-unverified.
- Constructor proof fields: deliberately incomplete diagnostic holes; no accepted proof terms.
- Grid invariant establishment: encoded in the `Some` branch and constructor proof entry, not yet mechanically verified.
- Runtime tests, other Grid methods, full Grid validation workflow, and upstream checkout: unchanged.
- The `.dev` workflow now contains only cold and repeated `grid-impl-Grid-new` trials. It has not been dispatched.
- No compiler bootstrap, workflow dispatch, or BFS implementation was performed.
