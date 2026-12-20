# Phase 00.1 — Compiler Reuse Validation

## Outcome

The official command ran successfully on a fresh GitHub-hosted Ubuntu runner using the preserved compiler artifact. Bazel completed the `cat` target, exited 0, and printed `hello`. Its 59 successful actions include logic, contracts, theorem and typing checks for the Rattle toolchain dependencies. Compiler SHA-256 was unchanged before and after the run.

GitHub marked the **workflow** failed after the successful smoke command because a final assertion expected the exact live-progress string `Checking the verdict of //tests/programs/cat:cat`; that string was not present in the captured non-interactive Bazel log. This was a false-negative reporting guard, not a Rattle, proof-action, or `cat` execution failure. The run still provides direct compiler reuse evidence. It does not prove the compiler executable correct or verify any RattleLab BFS property.

- Repository: [kacmazm/rattle-bootstrap](https://github.com/kacmazm/rattle-bootstrap)
- Corrected workflow run: [50635088997](https://github.com/kacmazm/rattle-bootstrap/actions/runs/50635088997)
- Job: `Reuse bootstrapped compiler`; workflow commit `b9982314e92b7018d631a526dfa2fc945193b362`.
- Workflow conclusion: failure only at the post-run exact log-string assertion. Job ran from 14:05:37Z to 14:17:31Z (11m54s); measured setup through diagnostics was 706 seconds.
- Passed: runner preflight, ZIP digest verification, compiler digest verification, pinned source checkout, compiler installation, official `cat` Bazel command, expected stdout, compiler hash equality, and Bazel build actions.
- GitHub diagnostic artifact: `rattle-reuse-validation-50635088997` (ID `17370311731`, 5,777 bytes; expires 2027-01-03T14:17:26Z). Local evidence is in `research/artifacts/reuse-validation-50635088997/`.

The earlier run [50633502121](https://github.com/kacmazm/rattle-bootstrap/actions/runs/50633502121) failed sooner because the runner's GitHub CLI did not support `gh api --output`. That issue was fixed and is not the cause of the corrected run's failure.

The approved run completed. No retry was triggered. The original bootstrap workflow was not changed or triggered.

The replacement download command was tested locally against the original GitHub artifact using a separate temporary file:

```bash
gh api "repos/kacmazm/rattle-bootstrap/actions/artifacts/17368101314/zip" > "$archive"
```

It downloaded the 45 MB ZIP and produced the expected SHA-256. The corrected runner run independently confirmed that digest and the compiler file checksum.

## Runner evidence

The preflight passed on Ubuntu 24.04.5, Linux x86-64, Intel Xeon Platinum 8573C, 4 vCPU, AVX2, 16,759,279,616 bytes RAM, and 91,091,976,192 bytes available on `/`. Existing swap was 3 GiB and unused at preflight. The runner's Bazelisk wrapper first reported its global default, then the source directory's `.bazelversion` selected and verified Bazel 9.3.1.

## Artifact and execution evidence

On the runner, the artifact ZIP digest matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. The extracted 111,869,920-byte compiler and the installed `rattle/build/rattle` both matched `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. The checked-out source was exactly `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

The workflow checked the compiler digest immediately before and after the Bazel command:

```text
compiler_sha256_before=f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0
compiler_sha256_after=f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0
compiler_hash_unchanged=true
```

The upstream `BUILD.bazel` maps Bazel's `//:bootstrapped` compiler target to `build/rattle`; the validation installed the verified artifact there. In the pinned source directory Bazel reported 9.3.1. The official command exited 0, built 59 actions successfully, and ran `bazel-bin/tests/programs/cat/cat`, which printed `hello`. The log includes successful checks of `//bazel:checked_logic`, library contracts, theorems and typing. No exact cat verdict progress line was captured, which caused only the workflow's final `grep` assertion to fail after these results had been recorded.

The smoke/build step took 688 seconds (11m28s); the full job took 11m54s. The 45 periodic samples recorded a minimum `MemAvailable` of 6,194,376 KiB (about 5.91 GiB). At final collection, available RAM was 14,228,541,440 bytes, swap use was 86,016 bytes, and 80,211,226,624 bytes remained free on `/`. The small final swap use is not evidence of a material swap bottleneck.

## Local artifact integrity

The local, preserved bootstrap files were re-hashed before the run:

- Original ZIP SHA-256: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` — matches the recorded GitHub artifact digest.
- Compiler SHA-256: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` — matches the recorded compiler checksum.

The separate runner-side checks above confirmed the artifact download, integrity, installation and actual compiler-backed Bazel target execution.

## Bootstrap resource observations

The original bootstrap recorded 516 resource samples. The minimum `MemAvailable` was 8,083,352 KiB (about 7.71 GiB); all periodic samples reported the full 28,311,544 KiB of swap free. The final resource log recorded 176 KiB swap in use. This is consistent with swap not being a material measured bottleneck in that run, while avoiding the stronger claim that absolutely no swap was ever touched.

For the next investigation, profile CPU utilization, serial stages and AnTT interpreter time. These observations alone do not establish their relative contribution to the 4h18m bootstrap duration.

## Frontend regression tests

The existing web regression suite was rerun after the latest Build Provenance page changes:

```text
cd apps/web && npm run test
Test Files  2 passed (2)
Tests       16 passed (16)
Duration    3.94s
```

## Limits and next steps

Compiler reuse on this fresh runner is experimentally demonstrated. The GitHub workflow conclusion remains `failure` because its strict progress-text assertion was not portable to the captured Bazel output; correct that assertion before treating future workflow status as the overall result. The official smoke result itself and proof-related Bazel actions succeeded. No compiler bootstrap, `bootstrap.sh`, or Phase 03 work was performed.

Build Provenance displays the successful reuse evidence and the separate workflow assertion caveat. The successful original bootstrap remains documented in `bootstrap-success-report.md`.

## Evidence-gate correction (prepared after the recorded run)

The brittle progress-text assertion has been removed locally. The workflow now requests a Bazel Build Event Protocol JSON stream with `--build_event_json_file` and `--build_event_publish_all_actions`, then requires: Bazel command exit 0; exact program stdout `hello\n`; matching expected, before and after compiler SHA-256 values; successful completion of the `//tests/programs/cat:cat` target; and successful `RattleTheorem` and `RattleVerdict` action records, with no failed Rattle actions. It retains separate stdout/stderr and the raw event file as artifacts.

The checks use Bazel's structured event fields rather than terminal progress output. Bazel documents `BuildFinished` as authoritative command success/failure, and `--build_event_publish_all_actions` requests successful action events as well as failures ([Bazel BEP glossary](https://bazel.build/remote/bep-glossary), [Bazel command-line reference](https://bazel.build/reference/command-line-reference#flag--build_event_publish_all_actions)). The pinned upstream `rattle/bazel/proofs.bzl` emits Rattle proof actions with mnemonics `RattleLogic`, `RattleContracts`, `RattleTheorem`, `RattleTyping` and `RattleVerdict`.

The evidence validator was exercised locally against a synthetic passing BEP stream and failing scenarios (failed proof action, changed compiler hash, and wrong stdout); all expected accept/reject outcomes passed. This validates the gate logic only. No remote workflow has run with this correction, so it adds no new compiler execution or proof result and does not change the historical GitHub conclusion for run `50635088997`.

The correction and regression scenarios are committed and pushed as `f7abe0f9e1e83a1369b9a1e541dc1fe5c2a5e26d`. A read-only run-list check after pushing showed no new Actions run. Remote validation remains pending; the manual workflow was not triggered.
