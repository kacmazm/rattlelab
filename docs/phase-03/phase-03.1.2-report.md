# Phase 03.1.2 — Public Repository Migration & Second Rattle Validation

## Outcome

`kacmazm/rattlelab` is public. The one approved manual coordinate validation run completed and failed in the proof-bearing build. No retry was started, and the runtime tests were skipped because the build did not pass. The failure is an AnTT name-resolution error in the RattleLab proof file; it is not evidence of a compiler bootstrap failure or runner resource exhaustion.

## Publication and security gates

- The active GitHub account was verified as `kacmazm`; the repository was checked private before migration and verified public afterward.
- The previously exposed PAT was confirmed revoked and replaced by the user. The replacement value was never read. GitHub’s API confirmed that the `RATTLE_ARTIFACT_TOKEN` secret name exists; only its name/status was queried.
- The previously exposed diagnostic artifact `rattlelab-coordinate-50643666162` was absent from the repository artifact list. The original compiler artifact and the first failed workflow run were preserved.
- The original four-commit history is backed up in a mode-600 Git bundle outside the repository. The bundle passed `git bundle verify`; SHA-256: `6af03c741f7bc92dc7c612ace34fa2e499e5c06c53bcfb6f43a710f7460d54ed`.
- All four commits were rewritten locally with repository-only Git identity `Mustafa Ismet Kacmaz <11290170+kacmazm@users.noreply.github.com>`. Commit trees, messages, names and timestamps were preserved. The rewritten branch was pushed with `--force-with-lease` pinned to the previously verified remote SHA. The old local ref and reflogs were removed after backup verification. All five reachable commits now use the noreply author and committer address.
- The staged publication scan covered 17 files and found no credential values, personal email, personal machine paths, research checkouts, compiler artifacts, build caches or bootstrap-repository files.
- `LICENSE` is the full Apache-2.0 text copied byte-for-byte from the pinned upstream repository. `NOTICE` states RattleLab’s independent status and does not claim ownership of Anthropic’s Rattle/AnTT. `THIRD_PARTY_NOTICES.md` records 290 locked npm package entries and 47 Rust dependency packages; no unknown license entries were found. Package license metadata and README were updated.
- No compiler binary was published. The original compiler archive remains local and unchanged. The upstream GitHub artifact expires on 2026-12-27; no new remote compiler-storage location was approved or used.

## History mapping

The historical first coordinate run remains tied to its original source commit; the report does not rewrite that evidence.

| Original commit | Rewritten commit |
|---|---|
| `d7573d8c5d5f7f320c363d020cbc2f7637acf8b7` | `cad193f0be5ab5d140e80299f5c2f51733e7953a` |
| `9ad1b425ccd658c8925bb4cbab54ac766955f94f` | `a6c56feaf5a4cbcc8e66aedec0133bcbb1dc917a` |
| `64951752cf2ab4d86c7f39aa8174a55cf7ebf0f8` | `d1c69dcfaf2de2357fb60a1f49454fef86e94466` |
| `b8611b52a23323b4768ac26a798ab2befc511f4f` | `0cf52877c1fb201f5181fcc6562e86ccbe540c23` |

The publication and workflow commit is `2ee5e11340a90da4679c263c05316f073e369de7`.

## Validation run

- Run: [50673072742](https://github.com/kacmazm/rattlelab/actions/runs/50673072742)
- Event: `workflow_dispatch`; commit: `2ee5e11340a90da4679c263c05316f073e369de7`
- Job: failed after 12m43s; the run completed in approximately 12m53s.
- The original ZIP SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`.
- Compiler SHA-256 before and after the build matched `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.
- Pinned upstream checkout: `3237c1496bb7566637d2bacf51c67d8c984d4e56`. Bazel: `9.3.1`. No bootstrap or compiler rebuild ran.
- Runner preflight passed on Ubuntu 24.04.5, x86-64, AMD EPYC 7763, 4 vCPUs, AVX2.
- Bazel dependency fetch succeeded in 54.715 seconds. The proof-bearing target `//tests/rattlelab/coordinate:coordinate` ran for 687.998 seconds and exited 1.
- BEP recorded 16 `RattleTheorem` actions: 14 successful dependency actions and 2 failed coordinate actions (`coordinate` and `coordinate.tests`). No `RattleVerdict` action ran; verdict evidence is not required for this library target. The longest theorem action was `//library/core:core` at 259.598 seconds; `//library/std:std` took 237.904 seconds. These durations overlap, so their sum is not wall time.
- The three repeated inner `𝓁` binders no longer produced the previous “already in scope” errors. Both coordinate theorem actions reported the same three unresolved names:

  - `needs.impl-Coordinate-is_in_bounds-needs`
  - `needs.impl-GridDimensions-is_valid-needs`
  - `needs.flat_index-needs`

  For each, Rattle reported that `Rattle.coordinate.crate.needs` “has no … that can be named from here.” This establishes a name-resolution failure at the proof declarations. It does not establish whether the generated symbol spelling, visibility, or module/import shape is the underlying source-level mismatch. The explicit `grind` proof terms and default `auto` tactic were not evaluated against their arithmetic goals. Safe casts, overflow, flat-index bounds, and invalid-input obligations therefore remain untested by AnTT in this run.
- The runtime target `//tests/rattlelab/coordinate:coordinate_test` was skipped by the workflow gate. No runtime tests executed and no runtime correctness claim is made.

### Runner measurements

Measurements came from preflight plus a 5-second sampler (152 samples); they describe this runner instance only.

| Metric | Observed |
|---|---:|
| Available vCPUs / peak sampled CPU | 4 / 100% (4 vCPU-equivalents) |
| RAM | 15.61 GiB total; peak used 9.79 GiB; minimum available 5.82 GiB |
| Swap | 3.00 GiB total; peak used 86,016 bytes |
| Filesystem | 144.2 GiB total; 84.8 GiB free at preflight; minimum free 75.1 GiB |
| Dependency fetch | 54.715 s |
| Proof-bearing build | 687.998 s |
| Job elapsed | 12m43s |

CPU was fully occupied at least in one sample, but memory, swap and disk measurements show headroom. The theorem rejection was a source-level name-resolution error, not a demonstrated hardware failure.

## Evidence and local checks

- Sanitized run artifact: `rattlelab-coordinate-50673072742` (artifact ID `17384484824`, 83,113 bytes). The local copy is preserved in ignored `research/artifacts/coordinate-validation-50673072742/`; its build-event JSONL SHA-256 is `2d787b6df5634c4f3028cb4c1cd7ea4821c06b1f5556a76e1a36a2b4bd23b65c`. Credential-pattern scans found no matches in the artifact or downloaded workflow logs.
- YAML parsing and all nine embedded Bash syntax checks passed before publication. Evidence-validator regression scenarios passed for success, failed build/action, absent theorem evidence and changed compiler hash. Synthetic sanitizer checks passed for plain text and JSON/JSONL diagnostics.
- Frontend checks after Build Provenance changes: `npm test` passed (2 files, 16 tests); `npm run typecheck`, `npm run lint` and `npm run build` passed. `pnpm` was unavailable on the Mac, so the same package scripts were run with npm.

## Next step and limits

The next Rattle task is to inspect how this crate’s generated `needs` module exposes proof obligations, compare the exact local source/spec naming with pinned upstream conventions, and prepare a corrected proof source for review. Do not claim a mathematical property proved until a later authorized run produces successful theorem evidence. Keep the first and second failed experiments in the historical reports. Do not start BFS implementation until this coordinate foundation is accepted.

No workflow was retried. The existing run artifact remains available for 14 days. Durable storage for the compiler after 2026-12-27 is still unresolved; the local verified archive remains the current backup.
