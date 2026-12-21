# Phase 03.1.7 — Coordinate Proof Name Fix Validation

## Outcome

The `coordinate-` name correction resolved all three previous AnTT name-resolution failures. The checker reached the `flat_index` proof record and reported its remaining required fields. The run failed because those six fields were not supplied; it did not report a rejected theorem for the `returns` field itself. This is the first run to expose the actual coordinate proof obligations. No complete coordinate theorem passed, no RattleLab property can yet be claimed as verified, and runtime tests were skipped by the workflow gate.

## Provenance

- Workflow run: [50803902644](https://github.com/kacmazm/rattlelab/actions/runs/50803902644)
- Job: [Compile and check coordinate crate](https://github.com/kacmazm/rattlelab/actions/runs/50803902644/job/156784667636)
- Source commit: `4e98fc3d08fedfd4aaf8d7b59d6332f5eb2e980c`
- Trigger: one manual `workflow_dispatch`; no retry
- Upstream: `3237c1496bb7566637d2bacf51c67d8c984d4e56`
- Bazel: `9.3.1`
- Compiler reused from artifact `17368101314`; no bootstrap or compiler rebuild

## Exact checker diagnostics

Both the library and test theorem actions emitted the same diagnostic:

```text
error: missing field(s) of `needs.coordinate-flat_index-needs`: returns-then-not-is_in_bounds, cast-row, cast-col, cast-width, overflow_mul-result, overflow_add-result
  --> tests/rattlelab/coordinate/proofs/Lib.antt:17:25
   |
17 | coordinate-flat_index = record { returns = λ known. grind }
   |                         ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
found 1 error
```

The earlier three “has no … that can be named from here” errors are absent. Thus the module-qualified names matched generated declarations and AnTT entered proof-record checking. The missing obligations are:

| Generated field | Meaning from the field name | Status |
|---|---|---|
| `returns-then-not-is_in_bounds` | Return-value obligation for the branch that is not covered by `is_in_bounds` | Required; no term supplied |
| `cast-row` | Proof obligation for converting `row` from `u16` to `u32` | Required; no term supplied |
| `cast-col` | Proof obligation for converting `col` from `u16` to `u32` | Required; no term supplied |
| `cast-width` | Proof obligation for converting `width` from `u16` to `u32` | Required; no term supplied |
| `overflow_mul-result` | Multiplication overflow/result obligation | Required; no term supplied |
| `overflow_add-result` | Addition overflow/result obligation | Required; no term supplied |

The provided `returns` field has no separate diagnostic in this output. That is not equivalent to a complete accepted proof: the record is incomplete and the theorem action failed. `auto` did not fill these omitted fields. No theorem verdict was produced.

## Build and runtime evidence

- Bazel target: `//tests/rattlelab/coordinate:coordinate`
- Bazel exit status: 1
- Proof-bearing build duration: 730.975s (Bazel stderr elapsed 730.755s; critical path 409.50s)
- Total job: 13m17s
- Dependency fetch: 39.716s, exit 0
- BEP: 16 theorem actions total; 14 dependency theorem actions succeeded; the two RattleLab coordinate theorem actions failed on the same six missing fields; zero verdict actions
- Coordinate runtime tests: skipped
- Compiler SHA-256 before and after: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` (matched)
- Original artifact SHA-256: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` (verified during workflow)

Runner: Ubuntu 24.04.5 x86-64, Intel Xeon Platinum 8370C, 4 vCPUs, AVX2, 15.62 GiB RAM, 3 GiB swap, 144.2 GiB disk. Peak sampled RAM used was 9.75 GiB, minimum available RAM 5.86 GiB, peak swap used 64 KiB, minimum free disk 75.1 GiB, and peak sampled CPU usage 100%. No memory or disk exhaustion was reported.

## Evidence

The sanitized artifact is preserved under ignored `research/artifacts/coordinate-validation-50803902644/` with the complete Bazel stderr/stdout, BEP JSON, resource samples, compiler checksum, artifact verification, dependency timings, and source provenance.

## Next step

The naming issue is resolved. The next proof iteration must supply the six named fields in `coordinate-flat_index` while retaining the existing contract and verification settings. Work from the actual generated obligations, preferably using AnTT holes or a proof-record skeleton to obtain each field's full type/context. Do not treat this failed run as evidence that any arithmetic obligation is impossible or solved. This report does not authorize another workflow dispatch.
