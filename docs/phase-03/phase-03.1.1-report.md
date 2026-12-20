# Phase 03.1.1 — Proof Diagnostics, Security Remediation & Build Preparation

## Outcome

The first validation remains a genuine failed experiment. Its historical run is preserved; it was not rerun. The local proof file now removes the three duplicate level binders and uses the pinned upstream `auto` default tactic. This is a corrected proof attempt only: it has **not** been compiled or mechanically checked, and no runtime tests have executed.

The sole approved diagnostic artifact was downloaded and sanitized locally, then deleted from GitHub. No workflow was triggered, no compiler was rebuilt, and repository visibility was not changed.

## Diagnostic evidence and root cause

Evidence is retained under the ignored, access-restricted `research/artifacts/coordinate-validation-50643666162-sanitized/rattlelab-coordinate-50643666162/` directory. The original downloaded copy is also local and excluded from Git; its GitHub job-token occurrences were redacted in place after the sanitized copy was prepared. Sanitized JSON event records remain line-delimited JSON.

The pinned upstream `skills/rattle/SKILL.md` says a `mod proofs {𝓁}` binder supplies the level to declarations within that module. Its examples place `{𝓁}` on imported module paths when needed, while the local declaration itself does not rebind the same level. The pinned examples in `rattle/library/global/proofs/Lib.antt` and `rattle/library/core/tests/operators/proofs/Lib.antt` confirm this shape. `skills/antt/SKILL.md` documents `auto`, `grind`, `grind_qf`, and `omega`; upstream `rattle/docs/GUIDE.md` and working proof files use `auto` as the default tactic.

| Source | Exact diagnostic / goal | Function | Assessment | Proposed correction |
|---|---|---|---|---|
| `proofs/Lib.antt:9` | `level parameter 𝓁 is already in scope` | `impl-Coordinate-is_in_bounds` | Primary scope error: module already binds `𝓁`. | Remove the declaration's repeated `{𝓁}`; preserve the explicit level argument on the generated `needs` type. |
| `proofs/Lib.antt:12` | `level parameter 𝓁 is already in scope` | `impl-GridDimensions-is_valid` | Same primary scope error. | Same correction. |
| `proofs/Lib.antt:15` | `level parameter 𝓁 is already in scope` | `flat_index` | Same primary scope error. | Same correction. |
| `coordinate.rt:19` | `returns`: `result ≡ true → specs.InBounds ...` | `is_in_bounds` | Proof obligation after the function's branches; checker has branch facts for row and column comparisons. Not a hardware failure. | Use the branch facts and the expanded pair predicate; `auto` is now the documented default attempt. If still open, prove the two inequalities separately from the `if` branch facts. |
| `coordinate.rt:42` | `returns`: `result ≡ true → specs.DimensionsValid ...` | `is_valid` | Proof obligation after four boolean guards. Checker lists the success branch facts for both dimensions and both bounds. | Decompose into two `ValidDimension` components, then supply positivity and upper-bound facts from the successful branch. |
| `coordinate.rt:57` | `returns-then-not-is_in_bounds` | `flat_index` | Generated branch obligation: a `None` result must satisfy the postcondition, whose antecedent requires `Some index`; this is the disjoint-constructor case. | Let the default tactic close by constructor discrimination. No contract weakening is appropriate. |
| `coordinate.rt:60–62` | `cast-row`, `cast-col`, `cast-width`: value `< 2^32` | `flat_index` | Separate safe-conversion obligations. The input fields are `u16`; range metadata shows each `< 2^16`. | Prove each cast bound from its `u16` range before arithmetic. The pinned Rattle guide maps unsigned integers to `ℕ`; `omega`/`grind` are documented options. |
| `coordinate.rt:63` | `overflow_mul-result`: `row * width < 2^32` | `flat_index` | Multiplication-overflow obligation, not evidence that the runner caused theorem failure. | Establish the stronger size bound (`row < height ≤ 256`, `width ≤ 256`) then multiply; use a small arithmetic lemma if the tactic leaves nonlinear multiplication open. |
| `coordinate.rt:63` | `overflow_add-result`: `row * width + col < 2^32` | `flat_index` | Addition-overflow obligation. | Use `row < height`, `col < width`, and both dimensions ≤256; establish the final upper bound independently. |
| `coordinate.rt:63` | `returns`: `index < CellCount width height` | `flat_index` | Main row-major index theorem. Depends on valid dimensions, coordinate bounds, preserved casts, and overflow-safe arithmetic. | Split into lemmas: (1) valid dimensions imply positive and ≤256; (2) coordinate bounds; (3) `row*width + col < height*width`; (4) integer range/overflow facts. Then combine using the equality of multiplication order if required. |

The compiler emitted six distinct headline errors: three duplicate binders plus three function theorem failures. Each function diagnostic contains multiple open goals; those are obligations within the failed functions, not additional top-level errors. The test target also failed to build, so the test harness result `Executed 0 out of 1 test: 1 fails to build` means **zero runtime tests ran**.

### Mathematical proof split

For valid coordinates, the core Nat argument is:

`row < height`, `col < width` ⇒ `row * width + col < height * width`.

For the bounded grid, `height,width ≤ 256`; therefore the intermediate product and sum are at most 65,535 for a valid cell index, and the cell count is at most 65,536. The `u32` range is much larger, but the proof must still establish the generated cast and arithmetic obligations explicitly. The proof should not rely on an assumed theorem. Pinned upstream examples show `omega` for linear arithmetic and `grind` for arithmetic with products/cases; if nonlinear multiplication remains open, state and prove a reusable lemma rather than adding an axiom. The exact lemma term and tactic acceptance remain unverified until a later approved runner execution.

Invalid input handling is partly a runtime fact: the function checks invalid dimensions and out-of-bounds coordinates before casts and arithmetic and returns `None`. The result contract is conditional on `Some index`, so a `None` branch is discharged by constructor incompatibility, not by claiming that all invalid cases were tested or proved by runtime tests.

## Source change

`engines/rattle/proofs/Lib.antt` now:

- Keeps the existing outer `mod proofs {𝓁}` binder.
- Removes the duplicate `{𝓁}` binders from the three inner declarations.
- Adds the upstream-documented `auto` default tactic.
- Keeps the generated proof records and all contracts, while changing their explicit `returns` terms from `grind_qf` to the upstream-documented broader `grind` tactic. The `auto` default tactic applies to generated obligations not answered by explicit proof terms; it does not retry or rescue a failing explicit `grind` term. No axiom, admitted proof, unchecked build, weakened precondition, or disabled proof checking was introduced.

No claim is made that these changes close all generated obligations. A second remote validation workflow is proposed below but has not been created or triggered.

## Security remediation

- Verified active GitHub account: `kacmazm`.
- Verified the exact remote target before deletion: artifact ID `17374600194`, name `rattlelab-coordinate-50643666162`, run `50643666162`.
- Saved restricted local diagnostic evidence and a sanitized copy before deletion.
- Deleted only that artifact with the GitHub API and verified the artifact endpoint no longer returns it. The workflow run and original compiler artifact were not deleted.
- The diagnostic BEP included the run-scoped `GH_TOKEN` in Bazel `--client_env` arguments. The repository PAT was not present in the diagnostic artifact. The token is GitHub's per-job token, not the fine-grained artifact PAT; it was removed from the retained evidence. The local workflow now scopes `GH_TOKEN` to preflight rather than the Bazel environment, sanitizes files before upload, and skips upload if sanitization fails. The sanitizer redacts known token formats, credential environment assignments, sensitive JSON fields, and string values in JSON/NDJSON records.
- The fine-grained PAT value was pasted into chat in an earlier message. Treat it as exposed: revoke that PAT, create a replacement with the same minimum repository-scoped permissions, and update the `RATTLE_ARTIFACT_TOKEN` repository secret. Do not paste the replacement into chat or files.
- Secret scans on sanitized evidence found no remaining known token patterns. The directory stays under ignored `research/artifacts/` and has restrictive local permissions. No diagnostic evidence is staged or committed.

## Runner resources and improvement plan

The failed run observed a private standard runner with 2 vCPU, 8,317,911,040 RAM bytes, AVX2, and a 3 GiB swap file. Available RAM was 7,453,110,272 bytes at the start and 6,865,412,096 at the end; final swap use was 345,899,008 bytes. Available disk on the measured temp filesystem fell from 13,081,104,384 bytes to 2,332,540,928 bytes (97% used).

The earlier public runner preflight observed 4 vCPU and 15.6 GiB RAM. These are observations from different runs, not proof that repository visibility always guarantees those exact resources. The theorem failed because the proof source had scope errors and open proof obligations; there is no evidence that hardware caused the logical rejection. Resource limits did affect the surrounding build: the upstream `std` theorem action took about 481 seconds and the log reported jobs waiting with approximately 2.3–2.8 GiB available. The job used 66 Bazel actions, including 20 theorem actions, and the coordinate target took about 1,434 seconds.

Recommended improvements for a separately approved iteration:

1. Keep the per-run compiler artifact download and hash verification; delete the downloaded ZIP and duplicate staging tree after verified extraction when no longer needed.
2. Measure disk before and after checkout, compiler extraction, Bazel repository downloads, and theorem actions. Keep all work under the measured writable temp filesystem.
3. Capture peak RAM/CPU and filesystem use at intervals; existing start/end snapshots do not establish true peaks.
4. Consider only Bazel's external repository download cache for repeat runs, keyed to pinned toolchain/source inputs. Do not reuse theorem outputs or proof verdicts in a way that skips checking; preserve Bazel action keys and structured evidence.
5. Review Rattle rules for a direct narrow coordinate target or smaller dependencies. Do not remove required runtime libraries or bypass the standard library proof checks merely to meet the time budget.
6. Compare a public repository only after account usage, source disclosure, secret scope, and security implications are reviewed. No visibility change was made or approved here.

## Proposed second validation workflow

Keep the existing manual workflow and successful bootstrap workflow unchanged. For the next separately approved attempt:

- Reuse the pinned upstream source, Bazel 9.3.1, artifact ID and compiler/archive hashes; no bootstrap target.
- Sanitize all diagnostics before upload (including escaped JSON/NDJSON arguments), never pass `GH_TOKEN` or the artifact PAT into Bazel's environment, and verify with a secret-pattern scan.
- Run the narrow coordinate theorem/build target first and preserve complete structured proof events; if it fails, upload sanitized logs and stop. Run coordinate runtime tests only after successful build and proof checks.
- Record actual resource measurements and compiler hash before/after.
- Do not automatically retry and do not claim proof success without successful checker evidence.

## Local checks

- The source-level correction and report were reviewed against the pinned upstream examples and skill guidance.
- `scripts/sanitize-diagnostics.py` was syntax-checked and exercised against synthetic plain-text and JSON credential cases; the check used no real credentials.
- Existing coordinate evidence validator regression scenarios passed (valid evidence accepted; failed proof/build and changed compiler hash rejected).
- Workflow YAML parsing and `bash -n` checks for every embedded workflow command passed.
- Sanitized artifact files were checked for common GitHub token formats and for `GH_TOKEN` / `ACTIONS_RUNTIME_TOKEN` command arguments; no credential-pattern matches remain.
- Local Rattle compilation was not attempted because the preserved binary is Linux x86-64 and there is no approved local execution environment. No GitHub workflow was run.

## Decision boundary

Phase 03.1.1 is prepared for review. Before a second remote validation, review this proof attempt, rotate the exposed fine-grained PAT, and separately approve the proposed workflow execution. Repository visibility remains private unless explicitly changed later.
