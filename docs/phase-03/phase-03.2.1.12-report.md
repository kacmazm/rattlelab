# Phase 03.2.1.12 — Grid Constructor and Ghost Invariant

## Scope

Reviewed `AGENTS.md`, `docs/rattle-development-guide.md`, the Phase 03.2.1.11 contract audit, the exact sanitized evidence for successful focused `.dev` run [51026088057](https://github.com/kacmazm/rattlelab/actions/runs/51026088057), the current Grid source/spec/proof, and relevant constructor, Option, Vec and invariant examples in pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

`Grid::new`'s contract and proof entry were changed locally. The existing manually triggered `.dev` workflow was narrowed to cold and repeated trials for the single `grid-impl-Grid-new` selector. Runtime code, `is_obstacle`, `set_obstacle`, all five semantic predicates, runtime tests, and the full Grid validation workflow remain unchanged. The approved `.dev` dispatch and its result are recorded below; no compiler bootstrap occurred.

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

## Controlled focused validation — run 51029460195

Commit `e78504c8f302faff1c50789df9f869e76203497e` was pushed and exactly one manual run was dispatched: [run 51029460195](https://github.com/kacmazm/rattlelab/actions/runs/51029460195). The job completed with failure in 2m24s. The `.dev` workflow used the pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56` and Bazel 9.3.1.

The private vault retrieval, archive/compiler hash checks, pinned upstream checkout, source staging, and dependency preparation all passed. Archive SHA-256 was `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. Compiler SHA-256 before and after both trial calls and at final collection was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.

The target `//tests/rattlelab/grid:grid.dev` was run twice with `--only grid-impl-Grid-new`; both calls matched the selected needs declaration and exited 1:

| Trial | Duration | Exit | Result |
|---|---:|---:|---|
| Cold | 94.771s | 1 | AnTT record incomplete |
| Repeated | 0.755s | 1 | Same diagnostic |

Exact diagnostic in both logs:

```text
error: missing field(s) of `needs.grid-impl-Grid-new-needs`:
returns-then-not-is_valid, cast-width, cast-height, overflow_mul-cell_count, vec!cast-result
  --> tests/rattlelab/grid/proofs/Lib.antt:40:22
40 | grid-impl-Grid-new = record {
   |                      ^^^^^^^^
found 1 error
```

The generated needs diagnostic supplied **field names only**. It did not emit the expected mathematical type, `known` context, or proof goal for any of the five missing fields. It also did not print such information for the explicitly present `invariant_of-result` and `returns` entries, whose values remain `?` holes. Therefore those two holes are **not verified**, and the constructor obligation set was not fully exposed. The missing field names suggest validity-branch, cast, multiplication-overflow, and Vec cast obligations, but that grouping is only a name-based interpretation; exact semantics must not be inferred from suffixes. Their status is **reported missing; expected types/contexts not emitted**. No constructor proof obligation is accepted by this run.

`grid.dev` itself built successfully (25 actions on the cold invocation; one internal action repeated), then the selected `.dev` process failed on the incomplete needs record. This is not a theorem pass. Runtime tests were not invoked. No full Grid build or runtime validation ran.

Dependency preparation: 23.000s. Runner resource sampler: 27 samples, 4 vCPUs, peak CPU 99.85% (3.99 vCPU equivalents), peak memory used 5,097,205,760 bytes, minimum available RAM 11,367,071,744 bytes, 3 GiB swap with zero sampled use, minimum available disk 89,422,331,904 bytes. These readings do not indicate a resource failure. Sanitized evidence was downloaded to ignored `research/artifacts/grid-dev-51029460195/`.

### Resulting constructor obligation status

| Proof record field | Result |
|---|---|
| `invariant_of-result` | Present as `?`; expected type/context not emitted; not verified |
| `returns` | Present as `?`; expected type/context not emitted; not verified |
| `returns-then-not-is_valid` | Reported missing; type/context not emitted |
| `cast-width` | Reported missing; type/context not emitted |
| `cast-height` | Reported missing; type/context not emitted |
| `overflow_mul-cell_count` | Reported missing; type/context not emitted |
| `vec!cast-result` | Reported missing; type/context not emitted |

The required follow-up is to complete the generated record field set using a future authorized diagnostic/proof iteration that exposes each expected type and `known` context. Do not label a placeholder or a missing-field report as proof success. No retry was started.

## Local checks and final status

```bash
bazel run //tests/rattlelab/grid:grid.dev -- --only grid-impl-Grid-new
```

- `git diff --check`: passed.
- The focused `.dev` workflow YAML parsed successfully with Ruby Psych, and the local evidence test shell script passed `bash -n`.
- `bash scripts/test-grid-evidence.sh`: passed all positive and negative evidence-validator regression cases, including `SUCCESS`, numeric `0`, failed/missing theorem evidence, changed compiler hash, contradictory/malformed/missing BEP, and runtime test evidence. This checks the local evidence validator only.
- Rattle/AnTT `.dev` diagnostic run occurred, but it did not accept the constructor proof; no full theorem verification occurred.
- Constructor contract: emitted as part of the selected declaration and not reported as a syntax/type error, but the `.dev` run failed before proof completion; do not treat it as verified.
- Constructor proof fields and Grid invariant establishment: not mechanically verified.
- Runtime tests, other Grid methods, full Grid validation workflow, and upstream checkout: unchanged.
- The `.dev` workflow remains narrowed to cold and repeated `grid-impl-Grid-new` trials. No automatic retry or BFS implementation occurred.
- The complete sanitized run evidence is retained locally outside Git.
