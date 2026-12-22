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
git diff --check
ruby -e 'require "yaml"; YAML.load_file(".github/workflows/rattlelab-grid-dev.yml")'
bash scripts/test-grid-evidence.sh
npm run typecheck
npm run lint
npm test
```

- `git diff --check`: passed.
- The focused `.dev` workflow YAML parsed successfully with Ruby Psych, and the local evidence test shell script passed `bash -n`.
- `bash scripts/test-grid-evidence.sh`: passed all positive and negative evidence-validator regression cases, including `SUCCESS`, numeric `0`, failed/missing theorem evidence, changed compiler hash, contradictory/malformed/missing BEP, and runtime test evidence. This checks the local evidence validator only.
- Frontend checks after the Build Provenance update: `npm run typecheck` passed, `npm run lint` passed, and `npm test` passed (2 files, 16 tests).
- Rattle/AnTT `.dev` diagnostic run occurred, but it did not accept the constructor proof; no full theorem verification occurred.
- Constructor contract: emitted as part of the selected declaration and not reported as a syntax/type error, but the `.dev` run failed before proof completion; do not treat it as verified.
- Constructor proof fields and Grid invariant establishment: not mechanically verified.
- Runtime tests, other Grid methods, full Grid validation workflow, and upstream checkout: unchanged.
- The `.dev` workflow remains narrowed to cold and repeated `grid-impl-Grid-new` trials. No automatic retry or BFS implementation occurred.
- The complete sanitized run evidence is retained locally outside Git.

## Constructor proof completion trial — run 51031061832

Following the missing-field result, four fields with pinned precedent were filled using `grind`: `returns-then-not-is_valid`, `cast-width`, `cast-height`, and `overflow_mul-cell_count`. `invariant_of-result`, `returns`, and `vec!cast-result` remain diagnostic holes because their exact goals/contexts had not been available. Commit `1f827990490afebf210938e2758fde5df14f8f66` was pushed and exactly one focused workflow ran: [run 51031061832](https://github.com/kacmazm/rattlelab/actions/runs/51031061832). No retry occurred.

Vault retrieval, archive/compiler hashes, pinned upstream and dependency preparation passed. Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 was unchanged at `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Bazel 9.3.1 dependency fetch took 39.169s. Both calls targeted only `grid-impl-Grid-new` and exited 1: cold 100.583s; repeated 0.858s. The `.dev` target built in 25 cold actions, then reported three hole goals. Runtime tests and the full Grid build did not run.

### Exact emitted hole goals and available context

The cold and repeated logs emitted the same three errors:

```text
error: this hole needs `((0 < known.args.dimensions.width × known.args.dimensions.width ≤ 256)
× (0 < known.args.dimensions.height × known.args.dimensions.height ≤ 256))
× StorageLengthMatches known.args.dimensions.width known.args.dimensions.height
    known.vec!from_zero.result`
at proofs/Lib.antt:41:51; known : needs.grid-impl-Grid-new-known-6 {𝓁}

error: this hole needs `((0 < known.args.dimensions.width × known.args.dimensions.width ≤ 256)
× (0 < known.args.dimensions.height × known.args.dimensions.height ≤ 256))
× known.args.dimensions ≡ known.args.dimensions
× StorageLengthMatches known.args.dimensions.width known.args.dimensions.height
    known.vec!from_zero.result
× AllWalkable known.vec!from_zero.result`
at proofs/Lib.antt:42:22; known : needs.grid-impl-Grid-new-known-6 {𝓁}

error: this hole needs `known.cell_count.result < address_space known.target`
(unfolded: suc known.cell_count.result ≤ 256 ^ word_bytes known.target;
`word_bytes known.target` is stuck on `known.target.pointer_size`)
at proofs/Lib.antt:47:30; known : needs.grid-impl-Grid-new-known-5 {𝓁}
```

These are the expected types printed at the holes. The compiler showed the typed `known` binder and the projections present in each target, but did not expand the full generated record context or list every available projection. Do not claim more context than the diagnostic printed.

### Field outcomes

| Field | Outcome from this `.dev` trial |
|---|---|
| `returns-then-not-is_valid` | `grind` produced no diagnostic; accepted for this selected incremental proof trial |
| `cast-width` | `grind` produced no diagnostic; accepted for this selected incremental proof trial |
| `cast-height` | `grind` produced no diagnostic; accepted for this selected incremental proof trial |
| `overflow_mul-cell_count` | `grind` produced no diagnostic; accepted for this selected incremental proof trial |
| `invariant_of-result` | Unresolved hole. Goal requires `DimensionsValid` and `StorageLengthMatches ... known.vec!from_zero.result`; no proof accepted |
| `returns` | Unresolved hole. Goal requires `DimensionsValid`, dimension equality, storage length, and `AllWalkable`; no proof accepted |
| `vec!cast-result` | Unresolved hole. Goal is `cell_count < address_space target`; unfolded word-size bound is stuck on target pointer size |

The `grind` outcomes above mean only that those four selected proof terms caused no `.dev` diagnostic. The workflow still exited 1; there is no full theorem acceptance. The constructor invariant and postconditions remain unproved.

The key remaining platform obligation is explicit in `vec!cast-result`: the generated context treats target pointer size as stuck, so it has not established that `cell_count` fits `usize`. Do not assume the runner's x86-64 architecture is automatically present in this proof context. A future fix must use an upstream-supported target fact or a target-independent implementation/proof. The invariant/returns goals require connecting the `vec!from_zero.result` model to the exact replicated-false Vec semantics and using the valid-dimension facts; the logs do not print the expanded known-record fields needed to choose proof terms.

Runner samples: 32; 4 vCPUs; peak CPU 99.7% (3.99 vCPU equivalents); peak memory used 4,729,159,680 bytes; minimum available RAM 12,031,160,320 bytes; 3 GiB swap with zero sampled use; minimum free disk 85,978,279,936 bytes. Sanitized evidence is retained outside Git under `research/artifacts/grid-dev-51031061832/`. No source change or retry followed this run.

## Final status

- Four generated fields (`returns-then-not-is_valid`, `cast-width`, `cast-height`, `overflow_mul-cell_count`) had no error in the focused `.dev` trial.
- Three obligations remain unresolved: `invariant_of-result`, `returns`, and `vec!cast-result`.
- No constructor property or ghost invariant is reported as fully verified. No runtime tests ran. No BFS or other Grid method work began.
- Build Provenance and this guide record the run. A separate approved iteration is required before further proof edits or validation.

## Constructor final proof resolution trial — run 51034609839

After reviewing the exact goals from `51031061832`, proof commit `3a78e5e0d884da2a22f294cca7ebdfe6826c1d59` added two helper lemmas and filled the three remaining constructor proof fields. No contracts, runtime code, tests, Grid read/mutation proofs, Coordinate proof terms, validation workflows, or bootstrap files changed. The only source-file change was `engines/rattle/proofs/Lib.antt`.

### Proof terms and pinned upstream support

1. **Target address-space lower bound:** added
   `grid-target-address-space-lower-bound : (target : Target) → 2 ^ 32 ≤ address_space target`, with `grind_qf`. This is generic over the abstract target. It follows the exact pinned upstream pattern `examples/zlib/lemmas/specs/Ops.antt:14,19`, where `word_range` proves both `2 ^ 32 ≤ address_space t` and `address_space t ≤ 2 ^ 64` using `grind_qf`. `vec!cast-result` supplies `grind (grid-target-address-space-lower-bound known.target)`; no x86-64 premise is introduced.
2. **Maximum cell count:** added `grid-cell-count-at-most-65536`, using the two dimension upper bounds and multiplication monotonicity (`mul-le-mul_right height width_bound`, then `mul-le-mul_left 256 height_bound`) composed with `omega`. The monotonicity pattern is used by pinned upstream `examples/chunks/proofs/Halves.antt:18` and `library/std/proofs/Collections/Ordered/Sizes.antt:403`. This gives the arithmetic fact `width × height ≤ 256 × 256 = 65,536` without fixing the target architecture.
3. **Invariant and return:** `invariant_of-result` and `returns` now pass the dimensions upper bounds and the cell-count lemma to `grind`. Their targets remain exactly the prior generated goals: valid dimensions, dimensions equality, storage length, and all-walkable storage. Vec repeated-literal/replication semantics are grounded in pinned `library/alloc/src/vec.rt:783-790`, `library/alloc/src/vec/literal.rt:12-23,38`, and `library/core/proofs/Sequences/Slice/Filling.antt:10,25`. The `.dev` run is the first evidence for these submitted terms; it is not a full constructor theorem verdict.

### Controlled validation — run 51034609839

Commit `3a78e5e0d884da2a22f294cca7ebdfe6826c1d59` was pushed to `main`; exactly one `RattleLab Grid Constructor Development Trial` was dispatched: [run 51034609839](https://github.com/kacmazm/rattlelab/actions/runs/51034609839). It completed successfully in 2m40s. The selected target was `//tests/rattlelab/grid:grid.dev`, and both cold and repeated calls used `--only grid-impl-Grid-new`; both exited 0 and stdout stated: `grid passes its trial, given --only grid-impl-Grid-new. Only a build checks the rest, and gives a verdict.`

| Trial | Elapsed | Exit | Interpretation |
|---|---:|---:|---|
| Cold | 94.756s | 0 | Selected constructor `.dev` trial passed |
| Repeated | 0.782s | 0 | Selected constructor `.dev` trial passed in the same runner session |
| Bazel dependency fetch | 35.281s | 0 | Dependencies prepared |

Vault asset retrieval and integrity checks passed. Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. Compiler SHA-256 before and after both calls and at final collection was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Pinned upstream commit was `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel was 9.3.1. Runner: Ubuntu 24.04.5, x86-64, Intel Xeon 6975P-C, 4 vCPUs, AVX2. The sampler recorded 29 samples, 4.983 GiB peak memory used, 11.481 GiB minimum available RAM, 3 GiB swap with zero use, and 83.68 GiB minimum free disk. No resource constraint was implicated.

The `.dev` success means the selected `grid-impl-Grid-new` trial returned success with the submitted proof terms and no hole diagnostics. It does **not** provide the full Bazel build verdict that upstream's own message says is needed to check the rest. No runtime tests ran. Therefore mark the three former goals (`invariant_of-result`, `returns`, and `vec!cast-result`) as **selected `.dev` trial passed**, not as fully theorem-verified. The four previously supplied fields also remained in the selected record without diagnostics. Full Grid build, complete theorem acceptance, invariant verification in the final build, and runtime tests remain unverified. No retry was started.

Sanitized evidence is retained outside Git at `research/artifacts/grid-dev-51034609839/`. The only reported annotation was GitHub's Node.js 20 deprecation notice for pinned checkout/upload actions; it did not fail the job.

## Phase 03.2.1.13 — `Grid::is_obstacle` selected trial — run 51036852955

The constructor proof terms and Grid contracts were preserved. Commit `a7a61330ad5e74262307bb62fdfa42244280cc51` added a proof record for `grid-impl-Grid-is_obstacle` with the five lookup fields known from the earlier `51005340168` diagnostics and changed only the `.dev` workflow selector to `grid-impl-Grid-is_obstacle`. The target was `//tests/rattlelab/grid:grid.dev`; exactly one workflow run was started: [run 51036852955](https://github.com/kacmazm/rattlelab/actions/runs/51036852955).

### Exact outcome

The pinned compiler and Bazel `.dev` executable built successfully (25 actions cold). Both cold and repeated selected calls reached the generated `grid-impl-Grid-is_obstacle-needs` record, but both exited 1 before evaluating any supplied lookup proof term. Exact sanitized diagnostic:

```text
error: missing field(s) of `needs.grid-impl-Grid-is_obstacle-needs`:
returns-in-None, returns-in-None-clause-unnamed-2, cast-index,
returns-then-index-len, returns-then-index-len-clause-unnamed-2, in_bounds-value
```

The earlier five fields supplied in the record were `returns-in-None-clause-unnamed-3`, `returns-then-index-len-clause-unnamed-3`, `returns`, `returns-clause-unnamed-2`, and `returns-clause-unnamed-3`. This run establishes that the generated `needs` record has **six additional required fields**; the available diagnostics do not expose their expected types, full known-record projections, or proof goals. Do not infer their semantics from the names alone. The five supplied fields are **not evaluated**, not accepted or rejected. The six newly reported fields are **missing**, so their proof goals are also not evaluated. The function's exact postconditions have not been proven by this run.

### Integrity, time and resources

Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 before and after both trial calls and at final collection remained `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Upstream was pinned to `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel 9.3.1 was used. Dependency preparation took 35.281s. Cold trial took 95.215s (exit 1); repeated trial took 0.775s (exit 1). The job concluded failure after the evidence artifact was sanitized and uploaded.

Runner: Ubuntu 24.04.5, x86-64, 4 vCPUs, Intel Xeon 6975P-C, AVX2. The sampler recorded 29 samples, 4.782 GiB peak memory used, 11.683 GiB minimum available RAM, 3 GiB swap with zero use, and 83.25 GiB minimum free disk. Resource limits are not established as the cause. Runtime tests, full Grid theorem build, and `set_obstacle` were not run. Sanitized evidence is retained outside Git at `research/artifacts/grid-dev-51036852955/`. No retry or follow-up source edit was made.

### Pinned indexing evidence reviewed

`library/alloc/src/vec/bounds.rt:11-26` routes `Vec[index]` through slice checked indexing and requires the index to be below the vector length. `library/third_party/rust/alloc/src/vec.rt:61-69` models owned Vec contents as `List T`; `library/alloc/src/vec/bounds.rt:27-38` relates borrowed Vec and slice state; `library/core/specs/Lemmas/Unsafe/Elements.antt:27-31` provides `at_bound`; and `library/alloc/specs/Vec.antt:41` exposes `get_elem?`. These support the intended proof chain (bounds → in-range index → exact list element), but the current `.dev` run did not evaluate it because the needs record was incomplete.

The next diagnostic step must first discover the exact expected types and contexts for the six newly required fields. Do not add proof terms based solely on their names, modify contracts, or start `set_obstacle`/BFS without review.

## Phase 03.2.1.13 — Exact lookup goals from run 51047658930

To expose the missing field types, commit `35adaf369863e470ba843e77d2e191bdda84e775` added the six fields as diagnostic holes. The five earlier lookup fields and all constructor terms were left unchanged. Exactly one workflow ran: [run 51047658930](https://github.com/kacmazm/rattlelab/actions/runs/51047658930), selecting `grid-impl-Grid-is_obstacle` cold and repeated. Both `.dev` calls exited 1 (94.332s and 0.738s). The full Grid build and runtime tests were not run.

### Exact compiler goals and available context

Cold and repeated logs emitted the same six hole goals. The compiler printed the typed `known` binder and the projections used by each expected type, but not the complete generated record. This is the full context evidence available from this run:

| Field | Exact expected goal | Printed `known` type / projections |
|---|---|---|
| `returns-in-None` | `(blocked : Bool) → option-Option-make-None {𝓁} Bool ≡ some blocked → known.args.coordinate.row < known.args.self.now.dimensions.height × known.args.coordinate.col < known.args.self.now.dimensions.width` | `known : needs.grid-impl-Grid-is_obstacle-known-1 {𝓁}`; `args.coordinate`, `args.self.now.dimensions.{height,width}` |
| `returns-in-None-clause-unnamed-2` | `¬ InBounds known.args.coordinate.row known.args.coordinate.col known.args.self.now.dimensions.width known.args.self.now.dimensions.height → option-Option-make-None {𝓁} Bool ≡ none` | Same `known-1`; same coordinate/dimension projections |
| `cast-index` | `known.in-Some.field-0 < address_space known.target` (unfolded: `suc known.in-Some.field-0 ≤ 256 ^ word_bytes known.target`; pointer size is stuck) | `known : needs.grid-impl-Grid-is_obstacle-known-2 {𝓁}`; `in-Some.field-0`, `target` |
| `returns-then-index-len` | `(blocked : Bool) → option-Option-make-None {𝓁} Bool ≡ some blocked → known.args.coordinate.row < known.args.self.now.dimensions.height × known.args.coordinate.col < known.args.self.now.dimensions.width` | `known : needs.grid-impl-Grid-is_obstacle-known-5 {𝓁}`; coordinate/dimension projections |
| `returns-then-index-len-clause-unnamed-2` | `¬ InBounds known.args.coordinate.row known.args.coordinate.col known.args.self.now.dimensions.width known.args.self.now.dimensions.height → option-Option-make-None {𝓁} Bool ≡ none` | Same `known-5`; same coordinate/dimension projections |
| `in_bounds-value` | `Less {𝓁} known.index.result (length_in {𝓁} Bool known.deref.result.now)` (unfolded: `suc known.index.result ≤ length known.deref.result.now`; `length` cannot reduce because the slice model is opaque here) | `known : needs.grid-impl-Grid-is_obstacle-known-7 {𝓁}`; `index.result`, `deref.result.now` |

The names `option-Option-make-None`, `in-Some`, `length_in`, and the `known` projections above are copied from the compiler goals. The logs do not expose the remaining fields of `known-1`, `known-2`, `known-5`, or `known-7`; no unprinted facts are assumed.

### Proof status and supported next reasoning

All six fields are still **unresolved** diagnostic holes. The compiler did not accept or reject the five existing `grind` terms as a whole theorem; the selected run failed on the six explicit holes. Runtime behavior and semantic contracts were untouched. Do not convert these goals to `grind` solely from their labels.

The pinned source supports the ingredients but does not yet establish the missing generated context. `library/alloc/src/vec/bounds.rt:11-26` specifies Vec's indexed access safety bound, `library/third_party/rust/alloc/src/vec.rt:61-69` gives Vec an owned `List T` model, `library/alloc/src/vec/bounds.rt:27-38` relates Vec and slice states, `library/alloc/specs/Vec.antt:41` exposes `get_elem?`, and `library/core/specs/Lemmas/Unsafe/Elements.antt:27-31` provides `at_bound`. The constructor's generic address-space lower bound and `grid-cell-count-at-most-65536` remain available in the same proof module. However, `cast-index` also needs a bound on `known.in-Some.field-0`, and `in_bounds-value` needs a link between the index and the opaque slice length; their current goal logs do not show the exact facts required to compose these lemmas. The three Option goals suggest branch contradictions or `None` result equalities, but their supporting branch projections are not printed. Those proof terms remain open until their generated `known` fields are inspected.

Vault hashes remained correct: archive `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`, compiler `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` before/after. Upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`, Bazel 9.3.1. Dependency preparation: 35.281s. Runner: Ubuntu 24.04.5 x86-64, 4 vCPU, AVX2; 30 samples, 4.771 GiB peak memory, 11.693 GiB minimum available RAM, 3 GiB swap unused, 83.34 GiB minimum free disk. No resource failure is indicated. Sanitized evidence is outside Git at `research/artifacts/grid-dev-51047658930/`. No retry or `set_obstacle` work followed.

## Phase 03.2.1.13 — lookup proof resolution attempt (run after 51047658930)

The six diagnostic holes were replaced with evidence-based candidate terms. `returns-in-None` and `returns-then-index-len` use the pinned `none-ne-some` contradiction eliminator; the two invalid-bounds result fields use `refl`; `cast-index` passes the existing generic target address-space lower-bound helper to `grind`; `in_bounds-value` uses `grind` over the generated index/deref context and the explicit runtime bounds guard. The five existing `grind` fields, contracts, constructor proof, all five semantic predicates, runtime code and tests are unchanged.

Pinned support: `examples/zlib/lemmas/specs/Base/Lists.antt:12,111` demonstrates `none-ne-some` with `absurd`; `library/core/proofs/Sequences/Array/Iter.antt:17` imports it. Vec indexing and slice delegation are specified in `library/alloc/src/vec/bounds.rt:11-26`; Vec's list ownership model is in `library/third_party/rust/alloc/src/vec.rt:61-69`, its `DerefSlice.has_elements` equality in `:439-446`, and `library/core/specs/Lemmas/Unsafe/Elements.antt:27-31` proves an in-range index from successful `get_elem?`. The `cast-index` diagnostic exposed only the generated index and target projections; no width/height projection was printed, so the existing cell-count helper was not explicitly instantiated in that term. It can only be credited if the selected compiler evidence establishes that its bound follows from the generated context.

Pre-run local checks passed: `git diff --check`, no remaining proof holes, and all evidence-validator regression cases in `bash scripts/test-grid-evidence.sh`. These are not Rattle theorem evidence. **The run result and per-field status are recorded immediately below.**


### Controlled lookup validation — run 51050208047

Commit `fac45f931ca9bb88d248892569ff56f32e576fb7` was pushed to `main`; exactly one manually dispatched `.dev` run targeted `//tests/rattlelab/grid:grid.dev` with prefix `grid-impl-Grid-is_obstacle`: [run 51050208047](https://github.com/kacmazm/rattlelab/actions/runs/51050208047). The workflow completed with failure. No retry, full Grid validation, runtime test, `set_obstacle` work, or source edit followed.

The vault release was retrieved successfully. Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 before and after both trial calls and final collection matched `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Pinned upstream was `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel was 9.3.1. Dependency preparation took 35.705s. Cold and repeated calls exited 1 in 93.407s and 0.759s, respectively. The BEP identifies the selected `grid.dev` executable; this remained a `.dev` trial, not the full Grid theorem gate.

#### Exact diagnostics

Both calls printed the same two errors:

```text
error: bring in the `refl` of paths with a `use` line, from the module that has `◌≡◌`, or write the path from `a` to `a` as `λ i. a`
  --> tests/rattlelab/grid/proofs/Lib.antt:80:62
   |
80 |   returns-in-None-clause-unnamed-2 = λ known invalid_bounds. refl;
   |                                                              ^^^^
      `refl` is not a constructor of `std.Option.Option`, the data type that the expected type `option-Option-make-None {𝓁} Bool ≡ none` ends in: it is a constructor of `Prim.Id`
      (to paste this, add: from Rattle.core.contracts use option-Option-make-None; from RattleGenerated.Prelude use Bool; from std.Option use none)

error: bring in the `refl` of paths with a `use` line, from the module that has `◌≡◌`, or write the path from `a` to `a` as `λ i. a`
  --> tests/rattlelab/grid/proofs/Lib.antt:85:69
   |
85 |   returns-then-index-len-clause-unnamed-2 = λ known invalid_bounds. refl;
   |                                                                     ^^^^
      `refl` is not a constructor of `std.Option.Option`, the data type that the expected type `option-Option-make-None {𝓁} Bool ≡ none` ends in: it is a constructor of `Prim.Id`
      (to paste this, add: from Rattle.core.contracts use option-Option-make-None; from RattleGenerated.Prelude use Bool; from std.Option use none)
```

Root cause: `refl` was not imported from `std.Path`, so the submitted proof token did not resolve to the equality-path constructor. The compiler diagnostic says the expected type ends in `std.Option.Option` and points to `Prim.Id` for the intended constructor. The expected equalities reduce to reflexive path equalities, but the submitted token was not available as that path constructor. The checker itself suggests importing the equality-path `refl` or using the path lambda. The source was deliberately not changed after this single run.

#### Eleven field statuses

| Generated field | Result in run 51050208047 |
|---|---|
| `returns-in-None` | No diagnostic emitted for the submitted `none-ne-some`/`absurd` term; complete selected record failed elsewhere, so not claimed independently accepted or verified. |
| `returns-in-None-clause-unnamed-2` | **Rejected as written**: `refl` was not resolved as `Prim.Id.refl`; exact error above. |
| `cast-index` | No diagnostic emitted for the target-bound/`grind` term; not independently verified. The emitted goal exposed only index and target projections, so this run does not establish that the cell-count lemma was explicitly composed. |
| `returns-then-index-len` | No diagnostic emitted for the submitted `none-ne-some`/`absurd` term; overall record failure means no independent acceptance claim. |
| `returns-then-index-len-clause-unnamed-2` | **Rejected as written** for the same `refl` resolution error. |
| `in_bounds-value` | No diagnostic emitted for the submitted `grind` term. The exact desired index bound had been exposed earlier, but the failed selected trial is not proof acceptance; no separate successful `DerefSlice` model obligation was reported. |
| `returns-in-None-clause-unnamed-3` | No diagnostic emitted for the prior `grind` term; not independently verified. |
| `returns-then-index-len-clause-unnamed-3` | No diagnostic emitted for the prior `grind` term; not independently verified. |
| `returns` | No diagnostic emitted for the prior `grind` term; not independently verified. |
| `returns-clause-unnamed-2` | No diagnostic emitted for the prior `grind` term; not independently verified. |
| `returns-clause-unnamed-3` | No diagnostic emitted for the prior `grind` term; not independently verified. |

Thus nine fields produced no individual diagnostics, while two failed on a local name-resolution issue. Because both cold and repeated selected calls exited 1, **zero of the eleven fields are reported as compiler-verified**. No runtime tests ran. The workflow's compiler-integrity and sanitized-artifact upload steps passed; the `.dev` step failed.

Runner evidence (29 samples): Ubuntu 24.04.5 x86-64, Intel Xeon 6975P-C, 4 vCPU, AVX2, 15.3 GiB RAM, 3 GiB swap (zero sampled use); peak CPU 99.6% / 3.98 vCPU equivalents; peak memory used 4,974,735,360 bytes; minimum available RAM 11,489,533,952 bytes; minimum free disk 89,852,661,760 bytes. Resource pressure is not established as the cause. The sanitized artifact is retained outside Git at `research/artifacts/grid-dev-51050208047/`.

The run evidence is diagnostic only. A future correction needs to import the equality `refl` from `std.Path` or use the compiler-suggested path lambda, then receive separate approval for another run. This report does not authorize a retry.

After recording run `51050208047`, the Build Provenance page and this report were updated. Frontend checks in `apps/web` all passed: `npm run typecheck`, `npm run lint`, `npm test` (2 test files, 16 tests), and `npm run build`. These validate the documentation UI change only; no further Rattle workflow was run.

## Equality import correction — selected `.dev` run 51053931884

The only source change after `51050208047` was adding `refl` to the existing leading `from std.Path use ap, refl, ◌∙◌, ◌≡◌` import in `engines/rattle/proofs/Lib.antt`. Pinned examples already use this exact import form, including `library/alloc/proofs/Slot/Growing.antt:93` and `examples/ray_tracer/darboux/specs/Fundamental.antt:31`. The eleven lookup proof terms and all constructor terms, mathematical lemmas, contracts, and runtime code were preserved.

Commit `a3291c2fcbb77d681a45c12df33c913820902dfa` was pushed; exactly one manual focused workflow ran: [51053931884](https://github.com/kacmazm/rattlelab/actions/runs/51053931884). The target was `//tests/rattlelab/grid:grid.dev`, selector `grid-impl-Grid-is_obstacle`. The compiler printed: `grid passes its trial, given --only grid-impl-Grid-is_obstacle. Only a build checks the rest, and gives a verdict.` Both selected invocations exited 0: cold 101.903s, repeated 0.874s. Dependency preparation exited 0 in 28.037s. The workflow job concluded success. This is **selected `.dev` acceptance**, not a full Grid theorem verdict.

The former `refl` diagnostics did not recur. The selected `.dev` action accepted the `Grid::is_obstacle` proof record with its eleven fields present. Do not extrapolate this to complete Grid theorem verification. No runtime test or full Grid validation workflow was run. `set_obstacle` was not touched.

Vault retrieval succeeded. Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 before and after both trials and final collection was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Upstream commit: `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel: 9.3.1.

Runner samples (30 at 5-second intervals): Ubuntu 24.04.5 x86-64, Intel Xeon 6975P-C, 4 vCPU, AVX2, 3 GiB swap with zero sampled use; peak CPU 99.8% / 3.99 vCPU equivalents; peak memory used 4,845,228,032 bytes; minimum RAM available 11,915,087,872 bytes; minimum free disk 85,978,714,112 bytes. No resource failure occurred. Sanitized evidence is retained outside Git under `research/artifacts/grid-dev-51053931884/`.

Frontend checks after the Provenance update passed in `apps/web`: `npm run typecheck`, `npm run lint`, `npm test` (2 test files, 16 tests), and `npm run build`. No additional Rattle workflow was run.

## Phase 03.2.1.14 — `Grid::set_obstacle` generated-needs trial — run 51055939786

The historical full context from run `51005340168` was inspected before the proof record was added. It exposed the intended branch flow and two source-level contract goals, but that run predates the latest Coordinate and successful lookup proof state. The current proof record was therefore limited to the two historically reported fields (`returns` and `returns-clause-unnamed-4`) with `grind`; no contracts, runtime code, constructor/lookup proofs, predicates, or tests were changed. The `.dev` workflow was minimally retargeted to run only `grid-impl-Grid-set_obstacle` cold and repeated.

Commit `fffbcdb` was pushed and exactly one focused workflow ran: [51055939786](https://github.com/kacmazm/rattlelab/actions/runs/51055939786). Vault retrieval, pinned source, Bazel 9.3.1, archive/compiler checks, sanitization, and artifact upload passed. The `.dev` calls both exited 1 (cold 95.189s; repeated 0.774s); dependency preparation exited 0 in 32.523s. The selected target matched, but AnTT stopped because the current generated proof record is incomplete. Neither supplied proof term was evaluated.

### Current complete generated-needs field list

The exact sanitized diagnostic was:

```text
error: missing field(s) of `needs.grid-impl-Grid-set_obstacle-needs`:
returns-in-None, returns-in-None-clause-unnamed-2, returns-in-None-clause-unnamed-3,
returns-in-None-clause-unnamed-4, returns-in-None-clause-unnamed-5, cast-index,
returns-then-index-len, returns-then-index-len-clause-unnamed-2,
returns-then-index-len-clause-unnamed-3, returns-then-index-len-clause-unnamed-4,
returns-then-index-len-clause-unnamed-5, in_bounds-value, invariant_of-self,
returns-clause-unnamed-2, returns-clause-unnamed-3, returns-clause-unnamed-5
```

This gives 18 required fields total: the two supplied fields `returns` and `returns-clause-unnamed-4`, plus these 16 missing fields. Since the record check stopped at missing fields, this diagnostic provides **no expected types or known contexts** for the 16 missing fields, and it did not accept/reject the two supplied `grind` terms. Do not infer their mathematical goals from their names. In particular, the new `invariant_of-self` requirement confirms the mutation path has a separately generated invariant-preservation obligation; it has not been evaluated.

The prior run `51005340168` printed the ordinary default-tactic goals and detailed source context: invalid coordinates imply false, and `true` implies `CellUpdated`; it also showed the `flat_index` success bound/range, branch exclusions, `IndexMut`-related `deref_mut` old/new `has_elements`, `end-value` (`slice.new = set slice.old index blocked`), and the returned-self model. This is useful upstream-informed context, but it predates current generated field names and is not a substitute for the missing field types from `51055939786`. Pinned basis inspected: `library/core/src/ops/index.rt:17-25` (`IndexMut.index_mut_gives`), `library/alloc/src/vec/bounds.rt:21-26` (Vec IndexMut delegates to slice), `library/core/src/slice/index.rt:204-215` (`fits`/`LendsAt`), `library/core/src/slice.rt:265-275` (checked mutable indexing write-back), `library/core/specs/Sequences/Slice.antt:71-72` (`LendsAt` uses `set`), `library/third_party/rust/alloc/src/vec.rt:439-460` (Vec slice/list model), and `native.List.length-set` / the pinned `at_set_same` and `at_set_other` proofs in `library/core/specs/Lemmas/Unsafe/Elements.antt:43-55`.

### Proof outcome and limitations

| Item | Result |
|---|---|
| `returns` | Not evaluated: whole generated record rejected before field checking because 16 fields were missing. |
| `returns-clause-unnamed-4` | Not evaluated for the same reason. |
| 16 newly reported needs fields | Missing; expected types/contexts not printed; not evaluated. |
| Selected `.dev` | Failed, exit 1; not an acceptance. |
| Runtime tests / full Grid build | Not run. |
| Mutation properties and ghost invariant | Unverified. |

Compiler SHA-256 before/after both calls and final collection remained `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`; vault archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. Upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`. Runner: Ubuntu 24.04.5 x86-64, 4 vCPU, AVX2, 3 GiB swap with zero sampled use; 29 samples, peak CPU 99.7% / 3.99 vCPU equivalents, peak memory used 4,774,162,432 bytes, minimum available RAM 11,690,110,976 bytes, minimum free disk 89,424,932,864 bytes. No resource failure is indicated. Sanitized artifact is ignored at `research/artifacts/grid-dev-51055939786/`.

Local pre-run checks: `git diff --check`, Ruby YAML parse, Bash syntax check for embedded workflow scripts, and all `scripts/test-grid-evidence.sh` positive/negative cases passed. These do not verify Rattle proofs. No automatic retry or BFS/full Grid validation followed. A future iteration needs the 16 exact expected types/contexts (for example, an approved diagnostic-hole pass) before proof terms can be responsibly supplied; this report does not authorize another run.

After the run record and Build Provenance panel were updated, frontend checks in `apps/web` passed: `npm run typecheck`, `npm run lint`, `npm test` (2 files, 16 tests), and `npm run build`. No further Rattle run occurred.

## Phase 03.2.1.14.1 — mutation proof goal discovery — run 51057882959

The previous incomplete record listed 16 missing fields without types. This change kept the existing `returns` and `returns-clause-unnamed-4` terms intact and placed explicit diagnostic holes in the 16 missing positions. It changed no `.rt` source, contract, runtime test, predicate, constructor or lookup proof, or validation workflow. The pinned upstream mutation evidence was reviewed before the edit: `IndexMut`/`index_mut_gives` (`library/core/src/ops/index.rt:17-25`), Vec's mutable-index delegation (`library/alloc/src/vec/bounds.rt:21-26`), `fits`/`LendsAt` (`library/core/src/slice/index.rt:204-215`), checked mutable slice indexing and write-back (`library/core/src/slice.rt:265-275`), the `LendsAt` set relation (`library/core/specs/Sequences/Slice.antt:71-72`), Vec/list model relation (`library/third_party/rust/alloc/src/vec.rt:439-460`), and same-index/other-index list-update lemmas (`library/core/specs/Lemmas/Unsafe/Elements.antt:43-55`).

Commit `903eb7802444d8fbe789d73485f00f1aa1e79e7d` was pushed, then exactly one focused workflow ran: [51057882959](https://github.com/kacmazm/rattlelab/actions/runs/51057882959), target `//tests/rattlelab/grid:grid.dev`, selector `grid-impl-Grid-set_obstacle`. The complete sanitized artifact is retained locally at ignored `research/artifacts/grid-dev-51057882959/`.

### Run and integrity evidence

| Measure | Result |
|---|---|
| Workflow | Completed, failure; one dispatch |
| Dependency preparation | Exit 0, 37.348s |
| Cold focused trial | Exit 1, 92.637s |
| Repeated focused trial | Exit 1, 0.759s |
| Archive SHA-256 | `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` (matched) |
| Compiler SHA-256 | `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` before and after both trials and at final collection |
| Upstream / Bazel | `3237c1496bb7566637d2bacf51c67d8c984d4e56` / 9.3.1 |
| Runner | Ubuntu 24.04.5, x86-64, Intel Xeon 6975P-C, 4 vCPU, AVX2 |
| Resource samples | 30; peak CPU 99.75% (3.99 vCPU equivalents); peak memory used 5,195,890,688 bytes; minimum available RAM 11,268,386,816 bytes; 3 GiB swap, zero sampled use; minimum free disk 89,419,763,712 bytes |

The `.dev` executable and dependency fetch succeeded. Both selector calls reached the needs record and emitted the same 16 hole diagnostics, so selector matching is confirmed. Runtime tests and the full Grid validation workflow did not run.

### Exact generated goals and printed context

Both cold and repeated stderr emitted the following same expected types. The compiler printed `this_target : ThisTarget` for each hole and the outer lambda's `before : needs.grid-impl-Grid-set_obstacle-known-N {𝓁}` binder. It did not print a full expansion of any `known-N` record. Thus the expected type and projections shown below are the complete context actually emitted; no hidden fields should be assumed.

```text
returns-in-None
(before : needs.grid-impl-Grid-set_obstacle-known-1 {𝓁}) →
  ¬ InBounds before.args.coordinate.row before.args.coordinate.col
    before.args.self.old.dimensions.width before.args.self.old.dimensions.height →
  false ≡ false

returns-in-None-clause-unnamed-2
(before : needs.grid-impl-Grid-set_obstacle-known-1 {𝓁}) →
  before.args.self.new.dimensions ≡ before.args.self.old.dimensions

returns-in-None-clause-unnamed-3
(before : needs.grid-impl-Grid-set_obstacle-known-1 {𝓁}) →
  length before.args.self.new.occupied ≡ length before.args.self.old.occupied

returns-in-None-clause-unnamed-4
(before : needs.grid-impl-Grid-set_obstacle-known-1 {𝓁}) →
  false ≡ true → CellUpdated before.args.self.old.occupied before.args.self.new.occupied
    (before.args.coordinate.row * before.args.self.old.dimensions.width + before.args.coordinate.col)
    before.args.blocked

returns-in-None-clause-unnamed-5
(before : needs.grid-impl-Grid-set_obstacle-known-1 {𝓁}) →
  false ≡ false → StorageUnchanged before.args.self.old.occupied before.args.self.new.occupied

cast-index
(before : needs.grid-impl-Grid-set_obstacle-known-2 {𝓁}) →
  before.in-Some.field-0 < address_space before.target
-- unfolded: suc before.in-Some.field-0 ≤ 256 ^ word_bytes before.target

returns-then-index-len
(before : needs.grid-impl-Grid-set_obstacle-known-5 {𝓁}) →
  ¬ InBounds before.args.coordinate.row before.args.coordinate.col
    before.args.self.old.dimensions.width before.args.self.old.dimensions.height →
  false ≡ false

returns-then-index-len-clause-unnamed-2
(before : needs.grid-impl-Grid-set_obstacle-known-5 {𝓁}) →
  before.args.self.new.dimensions ≡ before.args.self.old.dimensions

returns-then-index-len-clause-unnamed-3
(before : needs.grid-impl-Grid-set_obstacle-known-5 {𝓁}) →
  length before.args.self.new.occupied ≡ length before.args.self.old.occupied

returns-then-index-len-clause-unnamed-4
(before : needs.grid-impl-Grid-set_obstacle-known-5 {𝓁}) →
  false ≡ true → CellUpdated before.args.self.old.occupied before.args.self.new.occupied
    (before.args.coordinate.row * before.args.self.old.dimensions.width + before.args.coordinate.col)
    before.args.blocked

returns-then-index-len-clause-unnamed-5
(before : needs.grid-impl-Grid-set_obstacle-known-5 {𝓁}) →
  false ≡ false → StorageUnchanged before.args.self.old.occupied before.args.self.new.occupied

in_bounds-value
(before : needs.grid-impl-Grid-set_obstacle-known-7 {𝓁}) →
  Less {𝓁} before.index.result (length_in {𝓁} Bool before.deref_mut.result.old)
-- unfolded: suc before.index.result ≤ length before.deref_mut.result.old

invariant_of-self
(before : needs.grid-impl-Grid-set_obstacle-known-8 {𝓁}) →
  record { valid : ((0 < before.args.self.old.dimensions.width × before.args.self.old.dimensions.width ≤ 256)
    × (0 < before.args.self.old.dimensions.height × before.args.self.old.dimensions.height ≤ 256))
    × StorageLengthMatches before.args.self.old.dimensions.width before.args.self.old.dimensions.height
      before.borrow-deref_mut.new }

returns-clause-unnamed-2
(before : needs.grid-impl-Grid-set_obstacle-known-9 {𝓁}) →
  before.args.self.new.dimensions ≡ before.args.self.old.dimensions

returns-clause-unnamed-3
(before : needs.grid-impl-Grid-set_obstacle-known-9 {𝓁}) →
  length before.args.self.new.occupied ≡ length before.args.self.old.occupied

returns-clause-unnamed-5
(before : needs.grid-impl-Grid-set_obstacle-known-9 {𝓁}) →
  true ≡ false → StorageUnchanged before.args.self.old.occupied before.args.self.new.occupied
```

### Interpretation and proof status

The generated record separates the invalid `flat_index` branch (`known-1`), conversion (`known-2`), later index/length branch (`known-5`), mutable index safety (`known-7`), post-mutation invariant (`known-8`), and final return contract (`known-9`). Field suffixes alone were not used to choose proofs; all 16 were holes for goal discovery.

The mutation properties are now concrete proof goals: invalid return, unchanged dimensions and storage on early exit, exact cell update on a success result, false-result storage preservation, safe target index conversion, a valid mutable slice index, and reconstruction of the Grid ghost invariant from the old dimensions plus `before.borrow-deref_mut.new`. However, the compiler did not expose projections inside the `known-N` records, so the facts needed to compose list update and old/new Vec models are not yet available.

`cast-index` has the same target type as the accepted selected lookup field. That lookup used `grind (grid-target-address-space-lower-bound known.target)` and the selected lookup trial passed. For this mutation `known-2`, the checker emitted only the binder type and target goal, not its index-bound assumptions; therefore the analogous term is a supported candidate, not yet accepted for mutation. `in_bounds-value` has an old mutable slice model, unlike the immutable lookup goal, and cannot inherit `is_obstacle`'s result without the mutable `IndexMut`/`LendsAt` context. `invariant_of-self` specifically requires the dimensions-valid and storage-length record for `borrow-deref_mut.new`; no post-write model equality was printed. The write-back/list-update upstream references establish the shape of the intended argument, but do not prove these project goals.

The two pre-existing `grind` fields (`returns`, `returns-clause-unnamed-4`) generated no separate error in either run. Because the selected `.dev` action failed on the 16 holes, neither field is labeled accepted, and no overall mutation proof was accepted. The 16 generated goal types were exposed; all 16 holes remain unresolved. The next proof edit requires either evidence-backed terms from the full known-record definitions in generated artifacts/source or a later explicitly approved diagnostic/proof trial. No automatic retry, runtime test, full Grid validation, or BFS work occurred.

## Phase 03.2.1.14.2 — completed mutation record — run 51064354419

After reviewing the exact emitted goals from `51057882959`, the holes were replaced with proof terms. No `.rt` code, contracts, tests, constructor proof, lookup proof or workflow definition changed. The proof record uses the verified lookup cast pattern (`grid-target-address-space-lower-bound`), `grind` for generated early-return and model goals, `cc` contradiction elimination for impossible boolean equalities, `length-set` for storage-length preservation, and an explicit `record { valid = ... }` for the post-mutation ghost invariant. These are terms submitted to the pinned checker; their status below comes from the selected run, not from local reasoning.

Pinned upstream support reviewed: `IndexMut.index_mut_gives` in `library/core/src/ops/index.rt:17-25`; Vec-to-slice mutable indexing in `library/alloc/src/vec/bounds.rt:21-26`; slice `LendsAt` and `fits` in `library/core/src/slice/index.rt:204-215`; checked mutable indexing write-back in `library/core/src/slice.rt:265-275`; `LendsAt`'s `set` equation in `library/core/specs/Sequences/Slice.antt:71-72`; Vec/list model equivalence in `library/third_party/rust/alloc/src/vec.rt:439-460`; list replacement lemmas `at_set_same` and `at_set_other` in `library/core/specs/Lemmas/Unsafe/Elements.antt:43-55`; `length-set` uses in `library/core/proofs/Sequences/Slice/Reordering.antt:16,72-81`; and the exact `absurd (cc only clash)` contradiction pattern in `tests/programs/cat/proofs/Events.antt:159` and `tests/programs/reopen/proofs/Race.antt:71-73`.

The control flow is reflected in the generated goals: no-index and out-of-range branches preserve the old state, while successful mutable indexing writes back `set old index blocked`. `CellUpdated` is exactly the list equation for that write-back; `length-set` supplies unchanged length. The generated invariant goal uses the existing old-state dimension validity and the updated Vec model. The term for each obligation, including the two fields present before this run, was accepted by the selected checker action as described in the matrix.

### Controlled selected `.dev` result

Commit `df1fb917a9f7659e94e0460e48fa764a71dbe94a` was pushed and exactly one focused workflow was dispatched: [run 51064354419](https://github.com/kacmazm/rattlelab/actions/runs/51064354419). It used `//tests/rattlelab/grid:grid.dev` and `--only grid-impl-Grid-set_obstacle`. Both cold and repeated invocations printed `grid passes its trial, given --only grid-impl-Grid-set_obstacle`; both exited 0. The workflow concluded success.

| Trial | Elapsed | Exit | Checker result |
|---|---:|---:|---|
| Cold | 99.156s | 0 | Selected mutation trial passed |
| Repeated | 0.825s | 0 | Selected mutation trial passed |
| Dependency preparation | 38.960s | 0 | Bazel dependencies prepared |

### All eighteen selected proof fields

| Field | Submitted proof shape | Selected `.dev` status |
|---|---|---|
| `returns-in-None` | `λ known. grind` | Accepted |
| `returns-in-None-clause-unnamed-2` | `λ known. grind` | Accepted |
| `returns-in-None-clause-unnamed-3` | `λ known. grind (length-set)` | Accepted |
| `returns-in-None-clause-unnamed-4` | contradiction elimination with `cc` | Accepted |
| `returns-in-None-clause-unnamed-5` | `λ known. grind` | Accepted |
| `cast-index` | Existing generic target lower-bound lemma composed with `grind` | Accepted |
| `returns-then-index-len` | `λ known. grind` | Accepted |
| `returns-then-index-len-clause-unnamed-2` | `λ known. grind` | Accepted |
| `returns-then-index-len-clause-unnamed-3` | `λ known. grind (length-set)` | Accepted |
| `returns-then-index-len-clause-unnamed-4` | contradiction elimination with `cc` | Accepted |
| `returns-then-index-len-clause-unnamed-5` | `λ known. grind` | Accepted |
| `in_bounds-value` | Reuses the accepted selected lookup `grind` pattern | Accepted |
| `invariant_of-self` | Explicit invariant record; `valid = grind (length-set)` | Accepted |
| `returns` | Existing `λ known. grind` retained | Accepted |
| `returns-clause-unnamed-2` | `λ known. grind` | Accepted |
| `returns-clause-unnamed-3` | `λ known. grind (length-set)` | Accepted |
| `returns-clause-unnamed-4` | Existing `λ known. grind` retained | Accepted |
| `returns-clause-unnamed-5` | Contradiction elimination with `cc` | Accepted |

“Accepted” means the selected `.dev` action accepted the proof record for this selector without diagnostics. The compiler's stdout explicitly warns: “Only a build checks the rest, and gives a verdict.” This is **not** full Grid theorem verification and does not establish that every Grid declaration/theorem was checked in a clean full build. The workflow does not run runtime tests. Thus the mathematical goals represented by these selected 18 fields passed the incremental trial; the full Grid target, runtime behavior tests, constructor/read theorem integration, and any BFS property remain outside this evidence.

### Provenance and local checks

Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. Compiler SHA-256 before and after both calls and final collection was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Pinned upstream: `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel 9.3.1. Runner: Ubuntu 24.04.5 x86-64, Intel Xeon 6975P-C, 4 vCPU, AVX2. Resource samples: 31; peak CPU 99.65% (3.99 vCPU equivalents); peak used memory 4,686,897,152 bytes; minimum available RAM 12,072,386,560 bytes; 3 GiB swap with zero sampled use; minimum free disk 85,985,464,320 bytes. Sanitized evidence is retained outside Git at ignored `research/artifacts/grid-dev-51064354419/`.

Before dispatch, `git diff --check`, workflow YAML parsing, and all positive/negative `scripts/test-grid-evidence.sh` regressions passed. The separate frontend Provenance update is recorded in the source commit that follows. No runtime test, full Grid validation, automatic retry, or BFS implementation was started.

After updating Build Provenance, frontend `npm run typecheck`, `npm run lint`, `npm test` (2 files, 16 tests), and `npm run build` all passed. These checks cover the evidence display and do not expand the Rattle theorem scope.

## Phase 03.2.1.15 — full Grid verification and runtime test — run 51067207567

The existing full workflow was dispatched once, without changing it: [run 51067207567](https://github.com/kacmazm/rattlelab/actions/runs/51067207567), source commit `bff8599e3e091c6d1bdeb84ad28328d70d0963db`. It used the pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`, Bazel 9.3.1, and the verified compiler retrieved from the private vault. The archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 before/after the theorem build, before/after runtime execution, and at final collection matched `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.

### Full theorem result

The complete Grid Bazel target `//tests/rattlelab/grid:grid` built successfully (Bazel exit 0; theorem build 746.697s). The workflow's structured BEP validator passed for the exact target. The build BEP contains 16 successful `RattleTheorem` actions, including `//tests/rattlelab/grid:grid` and `//tests/rattlelab/grid:grid.tests`; all 16 theorem actions succeeded. There are no `RattleVerdict` actions in this library build BEP. The subsequent test-target BEP records five successful `RattleTheorem` actions and two successful `RattleVerdict` actions for the Grid test harness targets. The test target itself compiled and its theorem/verdict actions passed, but its runtime `testResult` was `FAILED`.

No proof holes or unchecked assumptions were present in the staged Grid proof sources; a source scan found no `= ?;`, `axiom`, `admit`, `assume`, or `allow-holes` entries. No verification bypass was enabled. The full theorem build therefore passes for the Grid library target, including its contracts and proof record. This does not make the failed runtime suite pass.

### Runtime result

The actual test target was `//tests/rattlelab/grid:grid_test`. It executed eight named test cases: seven passed and one failed. The runner output was:

```text
ok      grid::tests::minimum_grid_and_coordinate
ok      grid::tests::maximum_grid_and_last_coordinate
ok      grid::tests::row_and_column_boundaries
ok      grid::tests::invalid_dimension_sizes_are_rejected
ok      grid::grid_tests::creates_minimum_empty_grid
timeout: the monitored command dumped core
FAILED  grid::grid_tests::creates_rectangular_grid_and_uses_row_major_obstacles: panicked
ok      grid::grid_tests::rejects_invalid_dimensions_and_coordinates
ok      grid::grid_tests::creates_maximum_supported_grid
7 passed, 1 failed
```

The saved runner output contains `timeout: the monitored command dumped core` followed by `panicked`. The 0.605s attempt was far below the harness's default 60s timeout, and pinned `run_tests.sh` maps status 124 to `timed out` but status 132 to `panicked`. Thus the test was classified as a panic, not an actual timeout. The output has no per-assertion marker, so it does not by itself prove which assertion panicked. Source inspection below establishes a deterministic false assertion at line 25; earlier runtime assertions cannot be excluded as the first panic without a rerun with instrumentation. The runtime test command exited 3 after 14.374s. The Bazel test BEP records one `FAILED` test result with exit code 1 and a 0.605s attempt; it records five successful theorem actions and two successful verdict actions. The runtime evidence validator correctly rejected the failed test evidence. Runtime case details by intended coverage:

| Coverage / case | Observed outcome |
|---|---|
| Minimum 1×1 coordinate and cell read | `minimum_grid_and_coordinate`, `creates_minimum_empty_grid`: passed |
| Maximum 256×256, 65,536 cells and final cell access/toggle | `maximum_grid_and_last_coordinate`, `creates_maximum_supported_grid`: passed |
| Row/column boundaries and invalid dimensions | `row_and_column_boundaries`, `invalid_dimension_sizes_are_rejected`: passed |
| Invalid coordinates and rejected mutations preserve previously set cell/storage count | `rejects_invalid_dimensions_and_coordinates`: passed |
| Rectangular obstacle insertion/removal, row-major lookup and neighbor preservation | `creates_rectangular_grid_and_uses_row_major_obstacles`: failed; source line 25 is demonstrably a false expectation for the stated 4×3 dimensions, but the log does not establish it was the first panic |

Do not claim all runtime semantics passed. The total suite is 7/8. The rectangular case's intended valid-cell mutation checks remain runtime-unconfirmed because the test aborts before the clear operation; the source also contains the invalid-coordinate expectation at line 25 described below.

## Phase 03.2.1.16 — rectangular runtime failure investigation

### Test source and row-major calculation

The original failing test remains unchanged at `engines/rattle/src/grid_tests.rt:15-30`. `GridDimensions::new(4, 3)` means width 4 and height 3: valid rows are 0–2 and valid columns are 0–3. For row-major storage, `index = row × width + col`:

| Coordinate | Bounds | Flat index | Expected stored value at that point |
|---|---|---:|---|
| (2,3) | valid | 11 | `true` after the first `set_obstacle` |
| (2,2) | valid | 10 | `false` |
| (1,3) | valid | 7 | `false` |
| (3,3) | invalid (`row == height`) | not defined for grid access | `is_obstacle` contract requires `None` |

The assertion at `grid_tests.rt:25` is `assert!(grid.is_obstacle(Coordinate::new(3, 3)) == Some(false));`. By the verified `is_obstacle` contract (`grid.rt:53-60`), an out-of-bounds coordinate returns `None`; the implementation also returns `None` when `flat_index` rejects it (`grid.rt:62-65`). Therefore this assertion's condition is false if execution reaches it, and Rattle's `assert!` macro panics on a false condition. This is a confirmed source-level test expectation mismatch. It is not evidence of a Grid runtime defect.

This source analysis does not prove that line 25 was the first failing assertion in the recorded process: the original run has no markers between assertions. Lines 20–24 are consistent with the contracts and row-major values above, but runtime execution of those exact operations was not individually logged. The only fully confirmed runtime evidence remains the failed test process. Do not reinterpret the 7/8 suite as successful, and do not change the expected result or remove the original test in this investigation.

### Harness and core-dump interpretation

At pinned upstream, `bazel/rules.bzl:523-537` creates a harness for each test; `bazel/run_tests.sh:41-50` invokes each test in its own process using `timeout` (default 60 seconds). The script documents at lines 11-12 that panic raises SIGILL; lines 17-19 map status 124 to `timed out` and 132 to `panicked`. Lines 48-50 suppress the shell's signal report while preserving the child status. `library/third_party/rust/core/src/macros.rt:16-20` defines `assert!` as a panic on false; its `panic!` calls `process::abort` at lines 8-13. The run's test attempt lasted 0.605s and was labeled `panicked`, so the `timeout: the monitored command dumped core` text is not evidence that the 60-second timeout fired. A core dump is consistent with the harness's panic/abort path. No segmentation fault or compiler/runtime defect is established by this output.

### Runtime implementation comparison

`Grid::set_obstacle` computes the validated flat index, checks it against `occupied.len()`, writes exactly that slot and returns true (`grid.rt:91-102`). `Grid::is_obstacle` rejects invalid coordinates before indexing, checks the storage length, and returns the selected cell (`grid.rt:62-73`). The full theorem build from run 51067207567 accepted the Grid contracts and proof actions, including `CellReadMatches` and `CellUpdated`; these are verified specifications, not independent proof that machine execution matched every runtime observation in the failed test. The test's `(3,3)` assertion contradicts the explicit invalid-coordinate contract. No evidence currently points to a compiler defect.

### Minimal reproduction and diagnostic plan (not executed)

The smallest source-level reproducer is a separate diagnostic-only test using `Grid::new(GridDimensions::new(4, 3))` and querying `(3,3)`. Under the existing API contract, it should check that the result is `None`; it must not alter the original test. For a future approved runner execution, preserve the original test and create a separately named temporary diagnostic case that emits an `eprintln!` marker immediately before each existing assertion (the pinned upstream has `eprintln!` usage in `tests/runner/headers/src/lib.rt:43`). Run the original case and diagnostic case separately, retaining each process exit status and stderr. If the markers show lines 20–24 pass and execution reaches line 25, the false expectation is confirmed as the first panic. Keep the original test and contracts intact until a separate correction is reviewed. No reproduction or new workflow was run in this investigation.

### Investigation boundary

No source, proof, test, workflow, or expected result was changed. No compiler execution, workflow dispatch, commit, push, retry, or BFS work occurred. The next review should decide how to correct the rectangular test while keeping the original failure documented as historical evidence; this investigation itself does not apply that correction.

### Timing, resources and evidence

| Measure | Result |
|---|---|
| Dependency fetch | Exit 0, 32.256s |
| Full theorem build | Exit 0, 746.697s; 70 Bazel actions |
| Grid runtime test target | Exit 3, 14.374s; 7 passed / 1 failed |
| Workflow | Completed with failure because the runtime target failed; no retry |
| Runner | Ubuntu 24.04.5, x86-64, 4 vCPU, AVX2 |
| Resource samples | 162; peak CPU 100% (4 vCPU equivalents); peak used memory 10,511,040,512 bytes; minimum available RAM 6,248,239,104 bytes; 3 GiB swap, peak sampled use 81,920 bytes; minimum free disk 80,112,594,944 bytes |

Sanitized BEP, command output and resource evidence are retained outside Git at ignored `research/artifacts/grid-validation-51067207567/`. Build BEP and theorem validator passed; runtime BEP is correctly rejected by `scripts/validate-grid-runtime-evidence.sh` because the test result is failed. The full theorem target is verified; complete runtime acceptance is not. No code was changed after the run, no automatic retry occurred, and BFS was not started.

## Phase 03.2.1.17 — approved rectangular test correction and full revalidation

Based on the Phase 03.2.1.16 finding and approval, the original test's `(3,3)` assertion now expects `None` via `.is_none()`. The test case and all other assertions remain in place, including walkable-neighbor checks at `(2,2)` and `(1,3)`, obstacle insertion/read/clear, and the post-clear read. No runtime implementation, contract, proof, compiler, upstream file, or workflow gate changed. Local `git diff --check`, workflow YAML parsing, shell syntax checks for the validation scripts, and all positive/negative Grid evidence-validator regression cases passed before dispatch. These local checks do not constitute Rattle runtime evidence.

Exactly one full validation was dispatched and completed successfully: [run 51127588326](https://github.com/kacmazm/rattlelab/actions/runs/51127588326), source commit `ae91cee3483095875adbfa7012dcdbc25aac1a88`. The job completed in 11m18s. Vault access succeeded; the archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`, and the compiler SHA-256 was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` at retrieval, before/after the theorem build, before/after runtime tests, and final collection. The compiler was not rebuilt. Pinned upstream was `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel was 9.3.1.

The full target `//tests/rattlelab/grid:grid` exited 0 in 603.489s. Its BEP recorded 16/16 successful `RattleTheorem` actions and successful target completion; the local exact-target build evidence validator passed. The test target BEP recorded 5/5 successful `RattleTheorem` actions and 2/2 successful `RattleVerdict` actions. `//tests/rattlelab/grid:grid_test` exited 0 in 11.935s; its single Bazel test result was `PASSED` (0.052s test attempt), and the exact-target runtime evidence validator passed. The target contains all eight test functions: `minimum_grid_and_coordinate`, `maximum_grid_and_last_coordinate`, `row_and_column_boundaries`, `invalid_dimension_sizes_are_rejected`, `creates_minimum_empty_grid`, `creates_rectangular_grid_and_uses_row_major_obstacles`, `rejects_invalid_dimensions_and_coordinates`, and `creates_maximum_supported_grid`. Bazel emitted an aggregate passing target result; the uploaded successful-run artifact does not retain individual printed `ok` lines, so individual durations are unavailable. The eight-case suite result is the passing test target, not a claim of separate timing evidence for every case.

Dependency preparation passed in 32.434s. Runner: Ubuntu 24.04.5 x86-64, AMD EPYC 9V45, 4 vCPU, AVX2. Resource sampler recorded 133 samples, peak CPU 100% (4 vCPU equivalents), peak used memory 10,406,916,096 bytes, minimum available memory 6,353,403,904 bytes, 3 GiB swap with 65,536 bytes peak sampled use, and minimum free disk 80,356,163,584 bytes. Full sanitized evidence is retained outside Git at ignored `research/artifacts/grid-validation-51127588326/`.

The corrected test now has an aggregate passing runtime result, including the rectangular case with the valid neighboring-cell assertions preserved. The previous 7/8 run `51067207567` remains historical evidence of the incorrect test expectation. Grid's full theorem and runtime acceptance gates passed in this run. No retry or BFS work was started.
