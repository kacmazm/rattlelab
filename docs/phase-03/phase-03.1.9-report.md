# Phase 03.1.9 — Coordinate Validation and Closeout

## Outcome

**Phase 03.1 coordinate foundation is complete.** Run [50815348646](https://github.com/kacmazm/rattlelab/actions/runs/50815348646) passed on GitHub Actions. The pinned compiler artifact was verified and reused; all theorem actions succeeded; the coordinate runtime test target passed; the corrected evidence validators passed; and the job concluded successfully.

This closes only the coordinate foundation. It does not implement BFS or verify general pathfinding properties. Phase 03.2 remains unstarted, and the Rattle engine is not yet available in the Laboratory.

## Evidence validator correction

Bazel 9.3.1 emits a successful build completion as:

```json
{"finished":{"overallSuccess":true,"exitCode":{"name":"SUCCESS"}}}
```

The previous validator required a numeric `finished.exitCode.code == 0`; Bazel omitted that field, so it falsely rejected run 50808617775 even though the build and theorem actions succeeded. Both build and runtime validators now accept either `code: 0` or `name: "SUCCESS"`, reject contradictory or failed status fields, require successful target completion and successful Rattle theorem evidence, and validate compiler hashes. The runtime validator also requires the requested test target to have a `PASSED` test result.

Local regression checks cover:

- Accepted: Bazel `SUCCESS` and numeric exit code `0` representations.
- Rejected: failed build, missing theorem evidence, failed theorem action, changed compiler hash, malformed BEP, missing BEP, and contradictory exit status.
- Runtime validator additionally rejects missing runtime-test evidence and failed runtime tests.
- The build validator was run against the preserved successful BEP from run 50808617775 and now accepts it.

Both scripts passed:

```text
scripts/test-coordinate-build-evidence.sh
All coordinate build evidence regression scenarios passed

scripts/test-coordinate-evidence.sh
All coordinate runtime evidence regression scenarios passed
```

`npm run typecheck` for `apps/web` also passed after the Build Provenance update.

The validator and regression updates, plus the prior-run Phase 03.1.8 and Build Provenance corrections, were pushed in commit `34c53c2`.

## Final controlled validation

- Run: [50815348646](https://github.com/kacmazm/rattlelab/actions/runs/50815348646)
- Job: `Compile and check coordinate crate`, successful; total job time 12m56s.
- Source commit: `34c53c2e92f1cf59a63e456260fb972cb6653391`.
- Upstream commit: `3237c1496bb7566637d2bacf51c67d8c984d4e56`.
- Runner: Ubuntu 24.04, x86-64, AVX2, 4 vCPU; Bazel 9.3.1.
- Original compiler artifact ID: `17368101314` from run `50604173564`.
- Artifact archive SHA-256: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`.
- Compiler SHA-256 at download, before/after theorem build, before/after runtime test, and final collection: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.
- Dependency fetch: 34.473 s.
- Proof-bearing Bazel build: exit 0 in 702.795 s.
- Coordinate runtime Bazel test: exit 0 in 12.537 s. The test target reports `Executed 1 out of 1 test: 1 test passes`; the individual test action took 0.035 s.
- Resource samples: 153 at 5-second intervals; peak memory 10.37 GB, minimum available memory 6.39 GB; 3 GiB swap with 81,920 bytes peak use; minimum available disk 80.37 GB; CPU reached 100% utilization.
- Evidence validator: passed. GitHub Actions job: passed.

## Theorem evidence

The structured BEP contains 16 `RattleTheorem` actions and all 16 succeeded, including `//tests/rattlelab/coordinate:coordinate` and `//tests/rattlelab/coordinate:coordinate.tests`. The explicit coordinate proof record was checked as part of the coordinate theorem action. All six fields were accepted:

| Proof field | Result |
| --- | --- |
| `returns-then-not-is_in_bounds` | Accepted |
| `cast-row` | Accepted |
| `cast-col` | Accepted |
| `cast-width` | Accepted |
| `overflow_mul-result` | Accepted |
| `overflow_add-result` | Accepted |

Each field uses `grind`; this run establishes that `grind` discharged all six obligations in the current generated context. No additional helper lemma was needed. The checker did not emit separate expected-type or `known`-context details because no field failed. This acceptance proves the generated `flat_index` obligations, not general BFS safety, termination, reachability, or shortest-path optimality.

## Runtime evidence

Runtime evidence is separate from theorem acceptance. Bazel ran `//tests/rattlelab/coordinate:coordinate_test`, and the target passed 1/1. This validates the current coordinate test target's selected cases on this runner; it is not a general proof and does not establish BFS behavior.

## Compiler artifact preservation

The GitHub compiler artifact expires on **2026-12-27**. The existing local archive and executable were independently re-hashed:

```text
archive  40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc
binary   f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0
```

Their local permissions are restricted to the current user (`0600` archive; `0700` compiler and containing directory). They remain under ignored `research/artifacts/` and were not committed, uploaded elsewhere, or published.

Recommended durable approach: keep the verified archive in the existing FileVault-protected local storage and create a second checksum-verified copy on an already available encrypted offline volume, if one is available. Keep both copies outside Git and record their hashes. No encrypted external volume was provisioned in this phase. A private managed object store could be considered only if an existing zero-cost account and its access controls are reviewed; no new service or binary upload is authorized here. A GitHub Actions artifact is not durable, and a public release is not appropriate for this compiler binary.

## Preserved evidence and limitations

The downloaded sanitized run artifact is under ignored `research/artifacts/coordinate-validation-50815348646/`. It contains compiler/artifact verification, Bazel build and test BEP, command logs, resource samples and source provenance. Historical run 50808617775 remains documented as a workflow evidence-validator false negative; its successful theorem evidence was not rewritten.

The compiler itself is not thereby proven correct. Phase 03.1 verifies this crate's coordinate obligations and selected runtime tests only. No BFS, end-to-end Rattle engine, JSON integration, or performance claim is included.
