# Phase 03.1.6 — Fourth Coordinate Verification

## Outcome

The one authorized validation run failed before checking the three coordinate proof bodies. The corrected proof-module shape was accepted far enough to enter theorem checking, but the same three generated `needs` symbols remain unnameable. Runtime tests did not run. The compiler hash was unchanged, and the captured resource measurements show no disk or memory exhaustion. No RattleLab coordinate property is verified by this run.

## Run provenance

- Workflow run: [50798158139](https://github.com/kacmazm/rattlelab/actions/runs/50798158139)
- Source commit: `f781214496d5a5c9ceee2e21ebe459c3f53a7030`
- Event: `workflow_dispatch`; job failed after 9m46s
- Upstream: `3237c1496bb7566637d2bacf51c67d8c984d4e56`
- Bazel: `9.3.1`
- Compiler reused from the preserved artifact; no bootstrap or compiler rebuild ran

The preflight diff review confirmed the proof structure correction was the only functional source change: `mod proofs` has no universe binder, the generated `needs` module import is unparameterized, and each public proof declaration binds and passes its own `{𝓁}`. Runtime code, contracts, explicit `grind` proof terms, tests, and verification settings were unchanged.

## Attempts and findings

| Attempt | Run | Change | Result |
|---|---|---|---|
| 1 | `50643666162` | Initial proof file | Three duplicate universe-binder errors; no proof goals evaluated |
| 2 | `50673072742` | Removed repeated inner binders | Three generated `needs` names unnameable |
| 3 | `50793823305` | Added `{𝓁}` to the needs import | Same three names unnameable |
| 4 | `50798158139` | Aligned module/import/declaration structure with the official guide | Same three names unnameable |

The fourth run establishes that the corrected universe-level syntax and proof-file structure are not sufficient to make these generated declarations nameable. It does not establish that the arithmetic proof terms are incorrect.

### Root cause confirmed by pinned upstream source and example

The proof references omitted the `coordinate` source-module component. All three declarations live in `engines/rattle/src/coordinate.rt`, loaded by `mod coordinate;` in `src/lib.rt`. Pinned upstream source defines `statements::name_of(path)` as taking an item's full path below its crate and replacing `::` with `-` (`compiler/proving/statements/src/names.rt`). The generated proof `needs` type is then formed from the planned function name plus `-needs` (`compiler/proving/proof-terms/src/builder/declarations.rt`, `needs_type`).

The pinned upstream test `tests/programs/allowing/jumping` demonstrates the exact convention. `src/main.rt` defines `Ones::nth` inside `mod source`, and `proofs/Nth.antt` names its generated goal `source-impl-Iterator-for-Ones-nth-returns` and references `needs.source-impl-Iterator-for-Ones-nth-returns-goal`. The official reference also states that paths are whole in AnTT. This confirms the `coordinate-` prefix is required for our nested module's generated names; the fourth-run errors are consistent with the compiler finding the `needs` module but not the unprefixed entries.

The local proof declarations have now been updated to use `coordinate-impl-Coordinate-is_in_bounds`, `coordinate-impl-GridDimensions-is_valid`, and `coordinate-flat_index`, with matching `needs.*-needs` references. Contracts, implementation bodies, and proof terms remain unchanged. This is an evidence-backed naming correction, not evidence that the arithmetic proofs will pass; a Rattle compiler check is still required.

### Exact diagnostics

Both `//tests/rattlelab/coordinate:coordinate` and `//tests/rattlelab/coordinate:coordinate.tests` theorem actions exited 1 with these diagnostics:

```text
error: `needs.impl-Coordinate-is_in_bounds-needs`: module `Rattle.coordinate.crate.needs` has no `impl-Coordinate-is_in_bounds-needs` that can be named from here
  --> tests/rattlelab/coordinate/proofs/Lib.antt:10:40

error: `needs.impl-GridDimensions-is_valid-needs`: module `Rattle.coordinate.crate.needs` has no `impl-GridDimensions-is_valid-needs` that can be named from here
  --> tests/rattlelab/coordinate/proofs/Lib.antt:13:40

error: `needs.flat_index-needs`: module `Rattle.coordinate.crate.needs` has no `flat_index-needs` that can be named from here
  --> tests/rattlelab/coordinate/proofs/Lib.antt:16:22
```

The repeated `𝓁` binder errors from the first run remain absent. The import and proof declarations parse, but the theorem types fail while resolving generated needs names. Consequently, arithmetic obligations, `auto`, and the explicit `grind` terms were not reached. BEP recorded 16 `RattleTheorem` actions: 14 upstream dependency theorem actions succeeded and the two coordinate actions failed. No `RattleVerdict` action ran. The coordinate runtime test target was skipped by the workflow gate.

## Integrity, timings, and resources

- Compiler SHA-256 before and after: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` (matched)
- Artifact archive digest: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` (verified by workflow)
- Runner: Ubuntu 24.04, x86-64, AVX2, 4 vCPUs, 15.62 GiB RAM
- Peak sampled memory used: 9.72 GiB; minimum available: 5.90 GiB
- Swap: 3 GiB total; peak used: 76 KiB
- Disk: 144.2 GiB total; peak sampled use: 69.1 GiB; minimum available: 75.1 GiB
- Samples: 114 at five-second intervals; peak CPU 100% (four vCPU equivalents)
- `bazel fetch`: 29.874s, exit 0
- Proof-bearing Bazel build: 525.006s, exit 1 (Bazel stderr reports 524.871s elapsed; 523.17s critical path)
- Full workflow: 9m46s

The runner had substantial disk and memory headroom. CPU reached full utilization, but the actual failure was symbol name resolution, not a resource error. Compared with the third run (678.484s proof build, 39.704s fetch), this build was shorter; timing variation does not change the theorem outcome.

## Evidence and limitations

Sanitized evidence is preserved in the ignored local directory `research/artifacts/coordinate-validation-50798158139/rattlelab-coordinate-50798158139/`, including full Bazel stderr, stdout, BEP events, resource samples, artifact verification, source provenance, and compiler checksum. The compiler artifact was not modified or republished.

No coordinate arithmetic proof, bounds property, flat-index property, overflow property, invalid-input property, or runtime behavior was established. The successful upstream core/std theorem actions are dependency evidence only; they do not verify RattleLab code.

## Recommended next step

Next, validate this correction with the pinned compiler. This report's original fourth-run result remains unchanged; the follow-up source correction requires a new workflow dispatch to establish whether names now resolve and whether the arithmetic proof bodies are accepted.

The upstream artifact expiration and durable compiler-storage decision remain separate. BFS is still out of scope.
