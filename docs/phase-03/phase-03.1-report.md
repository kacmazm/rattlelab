# Phase 03.1 — Rattle engine foundation report

## Status

The local crate, coordinate code, tests, AnTT specifications/proof attempt, evidence validator and manual workflow are prepared. **No RattleLab source has been compiled or mechanically verified yet.** The pinned Linux compiler was not run on macOS, and no GitHub Actions workflow was triggered because the cross-repository artifact credential is not configured.

## Source decisions

- Followed pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56` conventions: `.rt` sources, `specs/*.antt`, `proofs/*.antt`, `rattle_library`, `rattle_test`, and `grind_qf` proof terms.
- Coordinates hold zero-based `row` and `col`; dimensions hold `width` and `height`. Fields use `u16` because the accepted upper bound is 256. The flat index uses `u32`: the maximum legal index is 65,535, and maximum cell count is 65,536. This makes the arithmetic bound independent of host `usize` width. Converting this index to `usize` for future vector access still needs a target-aware proof.
- `flat_index` returns `None` for invalid dimensions or out-of-bounds coordinates and has an ensures clause for a returned flat index being less than the grid cell count. Runtime branch checks are included because an AnTT `requires` clause does not validate external input at runtime.
- Test cases cover 1×1, 256×256, last valid coordinates, row/column edges, out-of-bounds coordinates, invalid zero/257 dimensions and row-major values.

## Proof attempt and remaining verification

`specs/Lib.antt` defines valid dimension, grid bounds and cell count. `proofs/Lib.antt` supplies `grind_qf` terms for the two runtime-check contracts and the flat-index bound contract. `grind_qf` is used in actual upstream proof examples, but this specific proof has not been checked.

Expected obligations include deriving each successful `is_valid`/`is_in_bounds` branch from its contract; proving `u16` to `u32` casts preserve values; proving the multiplication/addition do not overflow; and proving `row * width + col < width * height` under the dimension and coordinate guards. The arithmetic bound is nonlinear and may need a helper lemma or a revised decomposition if `grind_qf` cannot close it.

No compiler diagnostic exists yet because the compiler can only be executed on the remote Linux runner and remote execution was deliberately held for approval. Thus the current proof file is an attempt, not evidence of proof acceptance; no holes, axioms or `proved = False` setting were added.

## Prepared workflow and execution gate

The manual workflow is [rattlelab-coordinate-validation.yml](../../.github/workflows/rattlelab-coordinate-validation.yml). It is `workflow_dispatch` only, pinned to Ubuntu 24.04, has a 30-minute timeout, verifies AVX2, artifact/compiler hashes and upstream commit, checks Bazel 9.3.1, stages the crate into a fresh runner checkout, runs the test target with structured BEP output, and uploads logs on failure or success. It does not call `bootstrap.sh` or build the compiler. Artifact retrieval requires the `RATTLE_BOOTSTRAP_ARTIFACT_TOKEN` Actions secret; the workflow exits before download if the secret is missing.

The local evidence validator checks Bazel command completion, target and test outcomes, successful theorem and verdict actions, and unchanged compiler hash. Its synthetic success/failure regression scenarios passed. YAML parsing and all extracted Bash run blocks passed syntax checks.

The private GitHub repository [kacmazm/rattlelab](https://github.com/kacmazm/rattlelab) was created and the reviewed source was pushed to `main` at commit `d7573d8`. Actions are enabled. The active account is `kacmazm`; `kacmazm/rattle-bootstrap` is public and the account has admin/push access. Artifact metadata is valid and reports the expected digest and expiration. An unauthenticated artifact ZIP request returned HTTP 401, so a narrow fine-grained credential is required: create a token for resource owner `kacmazm`, grant only `Actions: read` on `rattle-bootstrap`, and save it in the private RattleLab repository as secret `RATTLE_BOOTSTRAP_ARTIFACT_TOKEN`. The workflow's own `GITHUB_TOKEN` is repository-scoped and is not used for this cross-repository artifact download. The credential must not be sent in chat, committed, or printed. See [GitHub's artifact API](https://docs.github.com/en/rest/actions/artifacts) for the download endpoint's permissions. The exact download using that fine-grained token has not yet been validated, so no workflow was dispatched.

GitHub account settings showed the `GitHub Free` plan on December 20, 2026. Actions reported `$0` billable usage, `$0 / $12` included compute used, and `0 / 0.5 GB` Actions storage used; included limits reset in 12 days. One standard Ubuntu job capped at 30 minutes is within the currently displayed included usage. This is a point-in-time account reading, so check it again before later experiments. GitHub documents that private standard-runner usage consumes included compute, and only usage beyond the included allowance is billed ([billing documentation](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).

## Compiler storage after expiration

GitHub artifact `17368101314` expires on **December 27, 2026 at 13:20:02 UTC**. The local ZIP is preserved and checksummed. No GitHub Release, external mirror or other compiler upload was made. After expiration, a fresh hosted runner cannot obtain the compiler through the existing artifact URL. A durable private artifact destination or controlled encrypted transfer to an approved runner must be selected and approved before then; without that decision, future hosted runs after expiration are blocked. See [Phase 00 closeout](../phase-00/closeout-report.md) for the storage plan.

## Local checks performed

- `bash scripts/test-coordinate-evidence.sh`: success evidence accepted; failed command/proof evidence and changed compiler hash rejected.
- `bash -n scripts/validate-coordinate-evidence.sh scripts/test-coordinate-evidence.sh`: passed.
- Ruby YAML parse of `.github/workflows/rattlelab-coordinate-validation.yml`: passed.
- Extracted each workflow `run` block and ran `bash -n`: passed.
- `git diff --cached --check`: passed before commit.
- Staged-file review: 124 intended files; secret and personal-path pattern scan clean; no nested repositories, large binaries, compiler archives, build output or excluded research trees staged.
- `research/upstream` remained clean, and the historical bootstrap workflow copy remained byte-identical to the copy in `bootstrap-repo`.

No Rattle build, proof check, engine test, Rust change or frontend redesign was performed. The coordinate source and proof await configuration of the narrowly scoped artifact-read secret. Once it is set, the already-approved single workflow run can proceed and must not be automatically retried.
