# Phase 03.1 — Rattle engine foundation report

## Status

The local crate, coordinate code, tests, AnTT specifications/proof attempt and manual workflow are prepared. The first remote compilation attempt completed; it **did not produce a buildable crate, accepted proof, or executed runtime tests**. Rattle's theorem checker ran against the pinned compiler and rejected the current proof file. See the exact run evidence below.

## Source decisions

- Followed pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56` conventions: `.rt` sources, `specs/*.antt`, `proofs/*.antt`, `rattle_library`, `rattle_test`, and `grind_qf` proof terms.
- Coordinates hold zero-based `row` and `col`; dimensions hold `width` and `height`. Fields use `u16` because the accepted upper bound is 256. The flat index uses `u32`: the maximum legal index is 65,535, and maximum cell count is 65,536. This makes the arithmetic bound independent of host `usize` width. Converting this index to `usize` for future vector access still needs a target-aware proof.
- `flat_index` returns `None` for invalid dimensions or out-of-bounds coordinates and has an ensures clause for a returned flat index being less than the grid cell count. Runtime branch checks are included because an AnTT `requires` clause does not validate external input at runtime.
- Test cases cover 1×1, 256×256, last valid coordinates, row/column edges, out-of-bounds coordinates, invalid zero/257 dimensions and row-major values.

## Proof attempt and remaining verification

`specs/Lib.antt` defines valid dimension, grid bounds and cell count. `proofs/Lib.antt` supplies `grind_qf` terms for the two runtime-check contracts and the flat-index bound contract. `grind_qf` is used in actual upstream proof examples, but this specific proof has not been checked.

Expected obligations include deriving each successful `is_valid`/`is_in_bounds` branch from its contract; proving `u16` to `u32` casts preserve values; proving the multiplication/addition do not overflow; and proving `row * width + col < width * height` under the dimension and coordinate guards. The arithmetic bound is nonlinear and may need a helper lemma or a revised decomposition if `grind_qf` cannot close it.

The first remote attempt produced actual compiler diagnostics. Its failure, all open obligations, and the corrected local proof attempt are documented in [Phase 03.1.1](phase-03.1.1-report.md). The proof remains unaccepted; runtime tests did not execute.

## Prepared workflow and execution gate

The manual workflow is [rattlelab-coordinate-validation.yml](../../.github/workflows/rattlelab-coordinate-validation.yml). It is `workflow_dispatch` only, pinned to Ubuntu 24.04, has a 30-minute timeout, verifies AVX2, artifact/compiler hashes and upstream commit, checks Bazel 9.3.1, stages the crate into a fresh runner checkout, runs the test target with structured BEP output, and uploads logs on failure or success. It does not call `bootstrap.sh` or build the compiler. Artifact retrieval requires the `RATTLE_ARTIFACT_TOKEN` Actions secret; it is scoped to the artifact download step. The GitHub job token is scoped to preflight only so it is excluded from Bazel's event environment.

The local evidence validator checks Bazel command completion, target and test outcomes, successful theorem and verdict actions, and unchanged compiler hash. Its synthetic success/failure regression scenarios passed. YAML parsing and all extracted Bash run blocks passed syntax checks.

The private GitHub repository [kacmazm/rattlelab](https://github.com/kacmazm/rattlelab) is on `main`; the reviewed initial source commit was `d7573d8`, followed by workflow/report updates. The active account was verified as `kacmazm`; the bootstrap repo is public, Actions are enabled, and the expected compiler artifact was not expired at execution time. The cross-repository artifact download succeeded using the configured `RATTLE_ARTIFACT_TOKEN` secret and both archive/compiler hashes matched. The token value was not read or written by the local workflow commands.

GitHub account settings showed the `GitHub Free` plan on December 20, 2026. Actions reported `$0` billable usage, `$0 / $12` included compute used, and `0 / 0.5 GB` Actions storage used; included limits reset in 12 days. One standard Ubuntu job capped at 30 minutes is within the currently displayed included usage. This is a point-in-time account reading, so check it again before later experiments. GitHub documents that private standard-runner usage consumes included compute, and only usage beyond the included allowance is billed ([billing documentation](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).

## First remote validation attempt

- Workflow: [run 50643666162](https://github.com/kacmazm/rattlelab/actions/runs/50643666162), event `workflow_dispatch`, source commit `64951752cf2ab4d86c7f39aa8174a55cf7ebf0f8`.
- Overall result: **failure** after 24m31s. The job timeout was 30 minutes; the test/proof step used 1,434.0 seconds. Diagnostic artifact `rattlelab-coordinate-50643666162` was uploaded and downloaded locally under the ignored `research/artifacts/coordinate-validation-50643666162/` directory.
- Preflight passed on Ubuntu 24.04.5 x86-64, AMD EPYC 9V74, 2 vCPU, AVX2. RAM was 8,317,911,040 bytes; available RAM was 7,453,110,272 bytes at start and 6,865,412,096 at the end. Existing swap was 3 GiB; 345,899,008 bytes were used at the end. Available disk on the runner temp filesystem fell from 13,081,104,384 bytes to 2,332,540,928 bytes (97% used at the end).
- Artifact ZIP SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. Compiler size was 111,869,920 bytes; SHA-256 was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` both before and after Bazel. No compiler rebuild occurred. Upstream commit matched `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel was `9.3.1`.
- **Crate build:** failed at Rattle theorem generation/checking for `//tests/rattlelab/coordinate:coordinate_test`. Bazel executed 66 actions, including 20 `RattleTheorem` actions; the Rattle theorem action returned exit code 1 and Bazel reported `FAILED TO BUILD`.
- **Proof:** not accepted. Diagnostics report three `𝓁` level parameters already in scope in `proofs/Lib.antt` (lines 9, 12 and 15), followed by unresolved obligations for `Coordinate::is_in_bounds`, `GridDimensions::is_valid`, and `flat_index`. The flat-index obligations include its `None` branch, range proof for the `u16`→`u32` casts, `u32` multiplication/addition overflow bounds, and the desired index-below-cell-count postcondition. These are actual checker diagnostics; no axiom or proof bypass was added.
- **Runtime tests:** not executed. Bazel reported `Executed 0 out of 1 test: 1 fails to build`; there is no runtime pass/fail evidence for the coordinate cases.
- **Credential handling:** the first workflow placed the ephemeral job `GH_TOKEN` at job scope. Bazel's BEP event file consequently recorded that GitHub-issued token in `--client_env`; the repository PAT secret was step-scoped and was not passed to Bazel. GitHub revokes the job token when the run ends. The artifact is private and retained locally for diagnosis. The workflow is now corrected so `GH_TOKEN` exists only in the preflight step and cannot enter Bazel's environment. The local diagnostic artifact has restrictive file permissions. The exact diagnostic artifact was preserved locally in sanitized form and deleted remotely after verifying the artifact ID and run ID. No further workflow was run. The earlier diagnostic contained the run-scoped `GH_TOKEN` in Bazel command-line events; the repository PAT was not in the artifact. See the security remediation report for details.

## Compiler storage after expiration

GitHub artifact `17368101314` expires on **December 27, 2026 at 13:20:02 UTC**. The local ZIP is preserved and checksummed. No GitHub Release, external mirror or other compiler upload was made. After expiration, a fresh hosted runner cannot obtain the compiler through the existing artifact URL. A durable private artifact destination or controlled encrypted transfer to an approved runner must be selected and approved before then; without that decision, future hosted runs after expiration are blocked. See [Phase 00 closeout](../phase-00/closeout-report.md) for the storage plan.

## Local checks performed

- `bash scripts/test-coordinate-evidence.sh`: success evidence accepted; failed command/proof evidence and changed compiler hash rejected.
- `bash -n scripts/validate-coordinate-evidence.sh scripts/test-coordinate-evidence.sh`: passed.
- Ruby YAML parse of `.github/workflows/rattlelab-coordinate-validation.yml`: passed.
- Extracted each workflow `run` block and ran `bash -n`: passed.
- `git diff --cached --check`: passed before commits.
- Staged-file review: 124 intended files; secret and personal-path pattern scan clean; no nested repositories, large binaries, compiler archives, build output or excluded research trees staged.
- `research/upstream` remained clean, and the historical bootstrap workflow copy remained byte-identical to the copy in `bootstrap-repo`.

No second Rattle build was run. The current coordinate source and proof need review against the actual diagnostics before any further compilation. This Phase 03.1 report records the one approved attempt; do not automatically retry it.
