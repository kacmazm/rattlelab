# Phase 00 closeout

## Decision

The compiler reuse experiment is accepted as a successful reuse **experiment**, despite the GitHub job's historical `failure` conclusion. The overall workflow failed only in a final assertion that searched non-interactive console text for an exact Bazel progress line. The command itself exited successfully, produced exactly `hello`, completed the `cat` target, recorded successful proof-related Bazel actions, and left the compiler SHA-256 unchanged. The corrected evidence gate now uses structured Bazel Build Event Protocol data; it has not been run remotely.

This closeout does not claim that the Rattle compiler is verified, that a RattleLab BFS implementation exists, or that any RattleLab property has been proved.

## Preserved run history

| Run | Outcome | Preserved conclusion |
|---|---|---|
| [50604173564](https://github.com/kacmazm/rattle-bootstrap/actions/runs/50604173564) | Success | Official bootstrap reached equal Stage 4/5 compiler outputs and passed the upstream `cat` smoke/proof build. The upstream itself says the compiler executable is not theorem-covered. |
| [50633502121](https://github.com/kacmazm/rattle-bootstrap/actions/runs/50633502121) | Failure | Reuse attempt stopped at `gh api --output`, unsupported by the runner's GitHub CLI version. No compiler smoke execution. |
| [50634359420](https://github.com/kacmazm/rattle-bootstrap/actions/runs/50634359420) | Failure | A Bazel command option was placed in the startup-option position. No successful `cat` execution. |
| [50635088997](https://github.com/kacmazm/rattle-bootstrap/actions/runs/50635088997) | Workflow failure after smoke | Pinned compiler reuse, `cat` execution, `hello` output and proof-related actions succeeded; only the brittle exact-progress-text assertion failed. Evidence remains under `research/artifacts/reuse-validation-50635088997/`. |

The correction removes that text assertion and records Bazel's structured events. It was committed and pushed to `kacmazm/rattle-bootstrap` as `f7abe0f9e1e83a1369b9a1e541dc1fe5c2a5e26d`. Read-only `gh run list` after the push still showed `50635088997` as the newest run, so no run was started for this correction. Historical GitHub conclusions are not rewritten.

## Artifact expiration and durable storage

The original bootstrap artifact (ID `17368101314`) expires **December 27, 2026 at 13:20:02 UTC**. The GitHub reuse-run diagnostics have their own expiration and should not be mistaken for a compiler backup.

The original ZIP is preserved locally at `research/artifacts/rattle-bootstrap-50604173564.zip`; the extracted compiler, licenses, bootstrap logs, smoke-test records, checksums and provenance are in the sibling directory. The ZIP and compiler hashes have been independently rechecked and match the recorded SHA-256 values.

Durable-storage plan, without publishing binaries:

1. Keep the original archive immutable and retain its SHA-256, upstream commit, artifact ID, license, NOTICE and inventory together.
2. Before the Actions artifact expires, make a second copy onto an encrypted external drive or other encrypted offline storage. Recompute and compare the ZIP hash after copying; do not store it in the public bootstrap repository or main application repository.
3. Maintain a second encrypted backup in a separate physical location when available. Periodically verify hashes and readability.
4. Do not use a GitHub Release, public package, or public artifact mirror without separate approval; those would publish the compiler binary.

No external disk was available to this preparation, so the second physical copy has **not** been made. The local copy is not itself a durable backup.

## Current quality evidence

The reuse-evidence regression script validates exact stdout, unchanged compiler digest, successful Bazel `BuildFinished`, successful `//tests/programs/cat:cat` completion, and successful `RattleTheorem` and `RattleVerdict` action records. Local regression scenarios cover valid evidence and rejection of failed proof evidence, changed compiler hash, and unexpected stdout; all four scenarios passed with `bash tests/validate-reuse-evidence.sh` in `bootstrap-repo/`. The workflow parsed as YAML, every `run` block passed `bash -n`, both scripts passed `bash -n`, and `git diff --check` passed. The frontend regression suite was rerun after the latest Build Provenance page changes: `cd apps/web && npm run test` reported 2 test files and 16 tests passed (3.94 seconds).

## Boundaries

- No compiler bootstrap/rebuild was performed.
- No Linux compiler executable was run on macOS.
- No reuse workflow was triggered for this correction.
- No compiler release or binary publication was made.
- Phase 03 implementation has not started; its evidence-based plan is in `../phase-03/implementation-plan.md`.
