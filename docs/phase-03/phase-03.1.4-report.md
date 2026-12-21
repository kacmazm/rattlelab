# Phase 03.1.4 — Third Coordinate Verification

## Result

The single authorized validation run completed and failed in the proof-bearing build. The `{𝓁}` import form parsed and reached theorem checking, but it did **not** resolve any of the three generated `needs` names. The same three name-resolution diagnostics remain. The previous duplicate-universe-binder diagnostics remain absent. Since the proof obligations could not be referenced, the three arithmetic proof bodies were not checked. Runtime tests were skipped.

No proof term was changed and no retry was started. No RattleLab coordinate property is verified by this run.

## Run provenance

- Run: [50793823305](https://github.com/kacmazm/rattlelab/actions/runs/50793823305)
- Event: `workflow_dispatch`
- Source commit: `7c7522f02e8871a4222e125071ee4f9636bf9c6c`
- Job outcome: failed after 12m26s
- Upstream: `3237c1496bb7566637d2bacf51c67d8c984d4e56`
- Bazel: `9.3.1`
- Original compiler artifact: run `50604173564`, artifact `17368101314`
- Workflow remained the existing manual-only workflow with its 30-minute timeout. No bootstrap command ran.

## First, second and third attempts

| Attempt | Change or condition | Outcome | Runtime tests |
|---|---|---|---|
| First, run `50643666162` | Proof file contained duplicate inner `𝓁` binders | AnTT reported three “already in scope” binder errors; proof obligations were not evaluated | Not run |
| Second, run `50673072742` | Duplicate inner binders removed; needs import had no explicit `{𝓁}` | Three `needs.*-needs` names were reported unnameable; arithmetic proof bodies were not evaluated | Skipped |
| Third, run `50793823305` | Needs import changed to `use Rattle.coordinate.crate.needs {𝓁} as needs` | Import form parsed, but the same three names remained unnameable; arithmetic proof bodies were not evaluated | Skipped |

The third attempt therefore disproves the hypothesis that adding `{𝓁}` alone is sufficient. It does not by itself identify the remaining source-level cause. The pinned upstream examples that motivated this correction remain valid examples, but the RattleLab proof declarations differ in some other way that still needs investigation. Do not infer that `grind` failed: AnTT did not reach those arithmetic proof terms.

## Actual diagnostics and theorem evidence

Both failed target theorem actions reported the same errors:

```text
error: `needs.impl-Coordinate-is_in_bounds-needs`: module `Rattle.coordinate.crate.needs` has no `impl-Coordinate-is_in_bounds-needs` that can be named from here
  --> tests/rattlelab/coordinate/proofs/Lib.antt:10:36

error: `needs.impl-GridDimensions-is_valid-needs`: module `Rattle.coordinate.crate.needs` has no `impl-GridDimensions-is_valid-needs` that can be named from here
  --> tests/rattlelab/coordinate/proofs/Lib.antt:13:36

error: `needs.flat_index-needs`: module `Rattle.coordinate.crate.needs` has no `flat_index-needs` that can be named from here
  --> tests/rattlelab/coordinate/proofs/Lib.antt:16:18
```

The diagnostics appear for `//tests/rattlelab/coordinate:coordinate.tests` and `//tests/rattlelab/coordinate:coordinate`. The build-event file records 16 `RattleTheorem` actions: 14 dependency actions succeeded; the two coordinate actions exited 1. No RattleVerdict action ran. Because Bazel exited before the workflow's post-build evidence summarizer, there is no `proof-action-summary.json` in this run's artifact; the structured `bazel-build-events.json` and exact compiler stderr are available instead.

Interpretation:

- Corrected import syntax: accepted sufficiently for the compiler to enter theorem checking; no syntax or repeated binder error was emitted.
- Needs name resolution: still fails for all three names.
- Arithmetic obligations and `auto`/`grind`: not evaluated, so there is no acceptance or rejection evidence for them.
- Coordinate runtime tests: skipped by the workflow's intended stage gate.
- Verified RattleLab coordinate properties: none.

## Integrity, time and resources

The runner downloaded and verified the preserved archive before staging. The executable checksum was recorded before and after the proof build:

`f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`

Both values matched. The local archive was independently rechecked after the run and still matches `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`.

| Measurement | Actual result |
|---|---:|
| Runner | Ubuntu 24.04 x86-64, AVX2, 4 vCPUs |
| Total RAM | 15.62 GiB |
| Peak sampled RAM used | 9.57 GiB |
| Minimum sampled RAM available | 6.04 GiB |
| Swap | 3.00 GiB total; peak used 72 KiB |
| Disk | 144.2 GiB total; minimum available 75.1 GiB |
| Resource samples | 147 at 5-second intervals |
| Peak sampled CPU | 100% of runner / 4 vCPU equivalents |
| Dependency preparation (`bazel fetch`) | 39.704s, exit 0 |
| Proof-bearing Bazel build | 678.484s, exit 1 |
| Total job | 12m26s |

Resource measurements show no demonstrated memory or disk exhaustion. CPU reached full utilization in at least one sample, but the observed failure is explicit name resolution, not a resource error.

## Evidence files

The sanitized artifact is preserved locally in ignored `research/artifacts/coordinate-validation-50793823305/rattlelab-coordinate-50793823305/`:

- `preflight.log`
- `artifact-verification.log`
- `source-provenance.log`
- `bazel-version.log`
- `bazel-fetch-result.txt`, `bazel-fetch.stdout`, `bazel-fetch.stderr`
- `coordinate-build-result.txt`
- `bazel-build-events.json`, `bazel-build.stdout`, `bazel-build.stderr`, `bazel-build-combined.log`
- `resource-samples.csv`, `resource-summary.json`, `final-resources.log`
- `final-compiler.sha256`

The workflow sanitized diagnostic files before uploading. No credentials are included in the project commit. The original compiler artifact was neither changed nor published.

## Build Provenance update

The Build Provenance page now records run `50793823305` as a failed coordinate proof validation and separates it from the historical successful bootstrap and cat smoke test. It states the remaining name-resolution outcome, skipped runtime tests, theorem action counts, compiler hash, and measured dependency/build durations. It makes no formal verification claim for the coordinate crate.

Frontend checks after this evidence update: `npm run typecheck`, `npm run lint`, and `npm run build` all passed. The production build transformed 2,266 modules and completed successfully.

## Recommended next step

The follow-up source-level diagnosis and structural correction are documented in [Phase 03.1.5](phase-03.1.5-proof-structure-root-cause.md). That correction follows the official proof-file template and published community proof structure, but is not yet compiler-validated. A future Linux theorem check must establish whether names resolve before interpreting arithmetic proof results. Do not change tactics or weaken contracts to address this name-resolution issue.

The run did not validate coordinate arithmetic, bounds, overflow behavior, invalid-input behavior, flat-index range, or runtime behavior. BFS remains out of scope. The compiler artifact expiration and durable storage decision remain separate; the upstream artifact expires on 2026-12-27.
