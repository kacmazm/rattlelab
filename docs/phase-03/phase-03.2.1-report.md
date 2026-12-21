# Phase 03.2.1 — Verified Grid Foundation

## Status

The Grid foundation was committed and pushed as `001f75c6929ca1d4317e9c4672b13d41815d6a92`. Two initial controlled attempts stopped during private-vault retrieval: [run 50883893007](https://github.com/kacmazm/rattlelab/actions/runs/50883893007) and [run 50885801990](https://github.com/kacmazm/rattlelab/actions/runs/50885801990). After correcting the PAT's `Contents` permission, [run 50886546699](https://github.com/kacmazm/rattlelab/actions/runs/50886546699) successfully retrieved the compiler and reached the Grid build, which failed on five source type/method diagnostics. **No Grid theorem was accepted and no runtime test ran.** The accepted Phase 03.1 coordinate proof source was left unchanged.

The pinned upstream checkout was read-only during this work and remains at commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

## Implementation

Added `engines/rattle/src/grid.rt` and exported `Grid` from `src/lib.rt`. The representation is a `Vec<bool>` in row-major order with private `GridDimensions`. `Grid::new` rejects invalid dimensions and initializes one `false` value per legal cell. `is_obstacle` returns `None` for an invalid coordinate; `set_obstacle` returns `false` for an invalid coordinate and can set or clear a valid cell. Both operations guard the storage index immediately before calling the upstream vector's partial `at` or `at_mut` method.

The flat index is produced by the accepted `flat_index` implementation. Legal grids have at most 65,536 entries and a maximum legal index of 65,535. The implementation widens dimensions to `u32` before multiplying, then converts the bounded count/index to `usize`. The largest value converted is 65,536, which fits the 32-bit and 64-bit target widths described by the pinned upstream target model. The conversion and multiplication still require compiler evidence in this crate.

The grid operations do not implement neighbor generation, a queue, visited state, or BFS. Those remain out of scope for Phase 03.2.1.

## Upstream evidence used

All references below are in the pristine pinned checkout:

- `rattle/library/std/src/vec.rt` re-exports `::alloc::vec::*`; its `vec!` macro routes repeated literal values through `from_zero` and general repeated values through `from_elem`.
- `rattle/library/std/src/vec/reusing.rt` specifies that `from_zero(value, len)` produces a replicated list and that `length result ≡ len`. This is the upstream evidence for the occupancy-length behavior of `vec![false; count]`.
- `rattle/library/std/src/prelude.rt` exports `Vec` and the `vec` macro for standard-library clients.
- `rattle/tests/programs/vec/app/src/main.rt` demonstrates `Vec::new`, `push`, `len`, `at`, and mutable `at_mut` on a `Vec` dependency.
- `rattle/tests/programs/vec/vec/src/lib.rt` defines `Vec::new`, `len`, `push`, `at`, and `at_mut`. `at` requires the index to be below the model list length; `at_mut` has the same bound and specifies write-back behavior. The raw pointer access is inside the upstream implementation, not this application code.
- `rattle/tests/programs/vec/app/proofs/Main.antt` supplies explicit proofs for generated `at` and `at_mut` obligations. This supports treating those bounds as real proof obligations rather than assuming the methods are total.
- `rattle/library/std/tests/collections/elements/src/vectors.rt` and `rattle/library/std/tests/zeroed/src/main.rt` demonstrate vector construction and `vec![false; n]` for Boolean occupancy.
- `rattle/bazel/rules.bzl` and the current `engines/rattle/BUILD.bazel` establish the `rattle_library` and `rattle_test` conventions used by the existing crate.

The public standard library re-exports the allocation vector implementation, while the pinned checkout does not include the complete source of every `alloc::vec` implementation file as a local `.rt` module. The proof and API choices above therefore use the checked-in wrapper and actual upstream examples, not assumed Rust-only APIs.

## Specifications and proof attempt

`specs/Lib.antt` now models the occupancy storage as `List Bool` and defines separate predicates for `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, and `StorageUnchanged`. Contracts on `Grid::new`, `is_obstacle`, and `set_obstacle` state that:

- Successful construction has exactly `width × height` cells and the list equals a repetition of `false`.
- Reading a valid coordinate returns the optional value at that row-major list index.
- A successful write changes the old list to `set old index blocked`, which describes a single requested-cell update.
- A false write result leaves the storage list unchanged; the existing explicit length equality states that updates preserve storage length.
- Out-of-bounds reads return `None`, and out-of-bounds writes return `false`.

These specifications are written in the local source but have not been elaborated or checked by AnTT. The list `set` relation is the semantic frame: unaffected cells are unchanged by the definition of the `set` operation; the corresponding lemma/import obligations still need checker evidence.

`proofs/Lib.antt` adds the arithmetic lemma `grid-row-major-index-below-cell-count`, but does not ask `omega` to solve the original nonlinear goal unaided. It derives `row + 1 ≤ height`, applies the upstream `mul-le-mul_right` lemma, rewrites `(row + 1) × width` using `add-mul`, swaps `height × width` using `mul_comm`, and gives the resulting inequalities to `omega` for the remaining additive reasoning.

Evidence: pinned `rattle/examples/chunks/proofs/Halves.antt` uses exactly the same pattern in `room`: it applies `mul-le-mul_right`, rewrites with `add-mul`, then finishes with `omega`. `mul_comm` is imported from `native.Nat` in pinned `rattle/library/core/specs/Lemmas/Objects/Tails/Rounding.antt`. These examples support the decomposition, not a claim that `omega` solves arbitrary nonlinear multiplication. The pinned source search did not establish such a general capability. **The revised lemma remains unchecked in RattleLab.**

The following obligations remain separate and unverified until a normal proof-bearing Bazel target runs:

| Property | Current basis | Status |
| --- | --- | --- |
| Dimension range | Existing accepted `GridDimensions::is_valid` contract | **Not evaluated** |
| Flat index below cell count | Existing accepted `flat_index` contract plus new arithmetic lemma | **Not evaluated** |
| `u32` count multiplication does not overflow | 1–256 dimension bounds; maximum product 65,536 | **Not evaluated** |
| `u32` to `usize` conversion preserves the bounded value | Bound is at most 65,536; upstream target model is 32/64-bit | **Not evaluated** |
| `Vec::at` and `Vec::at_mut` index is below occupancy length | Constructor length contract and adjacent runtime length guard | **Not evaluated** |
| Storage length equals cell count | `StorageLengthMatches` constructor postcondition | **Not evaluated** |
| Obstacle read reflects the stored bit | `CellReadMatches` compares the result to the list lookup at the row-major index | **Not evaluated** |
| Successful obstacle update changes only the requested cell | `CellUpdated` requires the new list to equal `set old index value` | **Not evaluated** |
| Obstacle updates preserve vector length | Explicit old/new length equality | **Not evaluated** |
| Invalid coordinate write leaves storage unchanged | Every false result requires `StorageUnchanged`; bounds failure returns before mutation | **Not evaluated** |
| Successful construction initializes every cell walkable | `AllWalkable` requires the storage model to equal a repeated-false list | **Not evaluated** |
| Invalid coordinate cannot index storage | `flat_index` returns `None` first; methods return early; a second length guard immediately precedes `at`/`at_mut` | **Not evaluated** |

Generated `needs` field names for the new Grid methods cannot be confirmed without the Rattle compiler. No guessed proof record fields were added. The remote build must first expose the actual generated needs, theorem actions, and goals; any missing fields must then be addressed from those diagnostics before the code can be called verified.

## Runtime test cases prepared

`engines/rattle/src/grid_tests.rt` is included by `src/lib.rt` under `cfg(test)` and covers:

- 1×1 empty grid and walkable cell lookup.
- 4×3 rectangular storage and row-major obstacle lookup.
- Setting and clearing an obstacle.
- Zero and oversized dimensions.
- Out-of-bounds rows and columns for reads and writes.
- 256×256 allocation and access to the last legal coordinate.

These tests are prepared only. They have not run. They do not establish universal properties or substitute for AnTT proofs.

## Validation performed locally

- `git diff --check`: passed.
- Ruby/Psych YAML syntax parse for `.github/workflows/rattlelab-grid-validation.yml`: passed; static checks confirmed manual `workflow_dispatch` only, `contents: read`, and the 30-minute timeout.
- `bash -n` for the new Grid BEP validators and regression script: passed.
- `scripts/test-grid-evidence.sh`: passed all positive and negative BEP cases, including rejection of coordinate-only theorem evidence.
- The Grid BEP validators accepted the preserved Phase 03.1.9 build/test BEP when supplied its historical coordinate labels. This checks schema compatibility only; it is not evidence that Grid compiled or was verified.
- Pinned upstream `HEAD`: `3237c1496bb7566637d2bacf51c67d8c984d4e56`.
- Local compiler archive SHA-256: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` (matches the previously recorded value).
- Local compiler binary SHA-256: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` (matches the previously recorded value).
- No local `bazel` or Rattle executable is available for this macOS shell, so Rattle compilation, AnTT checking, and the prepared runtime tests were not run.

## Compiler vault and artifact continuity

The original GitHub Actions artifact expires on `2026-12-27`; the original archive and compiler remain preserved locally and their hashes match the recorded values. The user approved a private release vault. Repository `kacmazm/rattle-compiler-vault` was created and verified with `private=true`. Release tag `bootstrap-3237c14` now contains the original `rattle-bootstrap-50604173564.zip` as a private asset. Its GitHub API digest is the expected archive SHA-256. The release notes record upstream commit, source run/artifact, both hashes, and that the compiler is an upstream artifact. The uploaded ZIP contains the upstream `LICENSE` and complete `NOTICE`; no compiler was committed to the vault's Git history.

Before upload, the archive was checked for token-shaped strings, credential assignments, email addresses, and user-specific home paths. No such values were found. Log files contain only the generic GitHub-hosted runner path `/home/runner`. The original archive was not altered. The asset was then downloaded again through the authenticated GitHub CLI and independently verified: archive SHA-256 `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`, extracted compiler SHA-256 `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`, ZIP integrity passed.

GitHub's release documentation says each release file must be below 2 GiB, and lists no total release size or bandwidth quota; it also says repository read access is required to view a release. The 44.5 MiB archive is below the per-file limit. GitHub's billing documentation does not list release assets as a metered product; the workflow uses standard GitHub-hosted runner and Actions usage only when later dispatched. This vault creation/upload did not start a runner or purchase a service. See [About releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) and [How GitHub billing works](https://docs.github.com/en/billing/get-started/how-billing-works).

The Grid workflow uses the `RATTLE_VAULT_TOKEN` repository secret, intended to be a fine-grained read-only token scoped to this vault. The run failed at `gh release download` with `release not found` before retrieving the archive. The secret name was present in the repository at dispatch time, but the failure does not distinguish missing repository access from missing `Contents: read` permission. GitHub later reported that the secret was updated at `2026-12-21T19:50:23Z`; its value was not read. The corrected token path has not been validated by a runner. The release itself and account-authenticated download remain independently verified.

## Prepared validation workflow

`.github/workflows/rattlelab-grid-validation.yml` is manual-only, uses `ubuntu-24.04`, has a 30-minute timeout, and sets only `contents: read` for the job token. It retrieves the private release using the separate `RATTLE_VAULT_TOKEN` secret, verifies both hashes, checks out the pinned upstream commit, confirms Bazel 9.3.1, stages the crate into the `grid` package and builds `//tests/rattlelab/grid:grid` first. Runtime tests run only after a successful proof-bearing build and exact-target BEP validation.

The Grid evidence validators are distinct from the Phase 03.1 coordinate validators. Build evidence must contain a successful `RattleTheorem` action whose label is exactly the Grid build target; runtime evidence must contain the Grid test theorem action (the `.tests` label) and a passed test result for the exact Grid test target. Both require a successful Bazel command/target and unchanged compiler hash. Synthetic tests cover name `SUCCESS`, numeric `0`, failed/missing/contradictory evidence, missing/failed theorem, wrong coordinate-only theorem target, failed/missing runtime test, malformed/missing BEP, and changed compiler hash. The script also checks the actual Phase 03.1.9 BEP shape, as a schema compatibility check only.

## Controlled validation result

Run [50883893007](https://github.com/kacmazm/rattlelab/actions/runs/50883893007) used source commit `001f75c6929ca1d4317e9c4672b13d41815d6a92` on the public standard `ubuntu-24.04` runner. GitHub reports the run completed with conclusion `failure`.

| Check | Actual result |
| --- | --- |
| Runner preflight | Passed: Ubuntu 24.04.5, x86-64, Intel Xeon 6975P-C, 4 vCPU, AVX2, 16.46 GB RAM, 3 GiB swap, about 94.53 GB free disk |
| Vault release retrieval | Failed immediately: `release not found` |
| Archive SHA-256 on runner | Not evaluated |
| Compiler SHA-256 before/after | Not evaluated |
| Pinned upstream checkout/Bazel preparation | Not reached |
| Grid theorem build and evidence validation | Not evaluated |
| Generated `needs` fields / AnTT diagnostics | Not evaluated; compiler did not run |
| Grid runtime tests | Not evaluated; gated on theorem success |

The available preflight sample showed about 0.91 GB used RAM and no swap use. This short sample is not a peak-resource measurement. No Bazel dependency-fetch or proof duration exists for this run. The failure is an access/retrieval blocker, not evidence of a Grid compiler or proof failure. A sanitized diagnostic artifact was downloaded locally under `research/artifacts/grid-validation-50883893007/`; it contains preflight, resource, and validator-regression evidence but no compiler or source build outputs. Synthetic Grid evidence-validator regression cases passed before retrieval.

The secret was updated after this run. The first follow-up attempt is documented below.

## Secret-updated controlled validation

Before dispatch, authenticated GitHub CLI checks confirmed that the active account was `kacmazm`, the compiler vault was private, and release tag `bootstrap-3237c14` was visible to the account. The release contained asset ID `917298987`, named `rattle-bootstrap-50604173564.zip`, size 46,679,687 bytes, with the expected archive digest. These checks used the interactive GitHub CLI identity, not the Actions secret.

The one newly approved dispatch completed as [run 50885801990](https://github.com/kacmazm/rattlelab/actions/runs/50885801990) on source commit `5e1c7c755622170b4d3e69968ed35a940ad73198`. It failed at vault retrieval with the exact response:

```text
HTTP 403: Resource not accessible by personal access token
https://api.github.com/repos/kacmazm/rattle-compiler-vault/releases/tags/bootstrap-3237c14
```

The HTTP status confirms that the request made with the PAT in `RATTLE_VAULT_TOKEN` was forbidden. Likely causes include missing `Contents: read`, the vault repository not being included in that token's selected repositories, or an authorization/policy restriction on the fine-grained token. The account-authenticated release check and correct asset metadata show the release exists; they do not validate the secret's permissions. The token value was never read or logged.

| Check | Run 50885801990 result |
| --- | --- |
| Runner preflight | Passed: Ubuntu 24.04.5, x86-64, AMD EPYC 9V45, 4 vCPU, AVX2, 16,760,320,000 bytes RAM, 3 GiB swap, 91,090,022,400 bytes disk available |
| Vault tag/asset via Actions PAT | Failed: HTTP 403, `Resource not accessible by personal access token` |
| Archive SHA-256 | Not evaluated; download did not occur |
| Compiler SHA-256 before/after | Not evaluated; compiler was not present |
| Pinned upstream checkout/Bazel preparation | Not reached |
| Grid theorem build and evidence validation | Not evaluated |
| Every Grid safety and semantic proof obligation | **Not evaluated**; no generated `needs` or AnTT diagnostics were produced |
| Grid runtime tests | Not evaluated; correctly skipped because theorem build was not reached |
| Workflow conclusion | Failure at the retrieval step |

The run's resource artifact (`research/artifacts/grid-validation-50885801990/`) records one resource sample: approximately 0.90 GB used RAM, no swap use, and about 91.09 GB free disk. This sample is too short to describe build peak usage. The job ended about two seconds after its start marker; dependency preparation and theorem durations do not exist. The Grid evidence-validator synthetic regression tests passed before retrieval. The sanitized diagnostic artifact is ID `17475700153`.

The previous run 50883893007 returned `release not found`; run 50885801990 returned an explicit HTTP 403. After the PAT's `Contents` permission was corrected, the next approved run reached the compiler and Grid source, confirming that vault access is now working. Its build failure is detailed below.

## Grid build diagnostics

Run 50886546699 used the already preserved compiler and did not bootstrap it. The archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; the compiler SHA-256 was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` both before and after the build. Pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56` and Bazel 9.3.1 were used.

| Source | Exact diagnostic | Root cause / classification | Proof effect |
| --- | --- | --- | --- |
| `src/grid.rt:61:29` | ``Vec<bool, Global>` has no method `at` in scope` | API mismatch. The `at` method found in `tests/programs/vec/vec/src/lib.rt` belongs to that test's custom Vec, not `std::vec::Vec`. Pinned `library/alloc/src/vec/bounds.rt` implements Vec access through `Index`/`IndexMut`; the `at`/`at_mut` methods in `library/alloc/src/vec/block.rt` belong to `Slots<T>`. | Grid object/body generation failed; read safety and semantic proof obligations were not evaluated. |
| `src/grid.rt:89:24` | ``Vec<bool, Global>` has no method `at_mut` in scope` | Same Vec versus `Slots` API mismatch. | Grid object/body generation failed; write safety and semantic proof obligations were not evaluated. |
| `src/grid.rt:81:28` | `expected '()', found 'bool'` | `set_obstacle` is declared without a return type at line 66, so the function's inferred return type is unit while this branch returns `false`. | Compile-time type error; no proof result. |
| `src/grid.rt:87:20` | `expected '()', found 'bool'` | Same missing `-> bool` declaration; this is not a proof diagnostic. | Compile-time type error; no proof result. |
| `src/grid.rt:90:9` | `expected '()', found 'bool'` | Same missing return type on the final `true` expression. | Compile-time type error; no proof result. |

The body/object phase failed first. Bazel's keep-going behavior also attempted contract and theorem-related actions, whose logs repeated these source diagnostics; this is not evidence that the Grid proof records were accepted or that their generated obligations were checked successfully. The theorem evidence validator rejected the failed Grid target. Runtime tests were skipped by the workflow gate. The sanitized logs and BEP are preserved under `research/artifacts/grid-validation-50886546699/`.

| Grid obligation | Result in run 50886546699 |
| --- | --- |
| Dimension range / `GridDimensions::is_valid` use | Not evaluated |
| Flat index below cell count and arithmetic lemma | Not evaluated |
| Count multiplication overflow | Not evaluated |
| `u32` to `usize` conversion | Not evaluated |
| Read index bounds for Vec access | Not evaluated |
| Write index bounds for Vec access | Not evaluated |
| Storage length equals grid cell count | Not evaluated |
| Obstacle read returns stored value | Not evaluated |
| Update changes only the requested cell | Not evaluated |
| Update preserves storage length | Not evaluated |
| Invalid write leaves storage unchanged | Not evaluated |
| Constructor initializes all cells walkable | Not evaluated |

The theorem step lasted 693.418 seconds; total workflow duration was 12m36s. Bazel fetched/prepared dependencies in 37 seconds, and source staging took about 10 seconds. The 149 resource samples show 4 vCPU, peak CPU 100% (4 vCPU equivalents), peak RAM use 10,509,557,760 bytes, minimum available RAM 6,250,762,240 bytes, peak swap use 86,016 bytes, and minimum free disk 80,658,599,936 bytes. These measurements show that the Grid run reached the proof-bearing build on the available runner; they do not explain the source diagnostics.

## Next step

The vault path is now validated end to end. Before another validation, correct the two evidenced source issues without changing the mathematical contracts: use the pinned `Vec` access API and give `set_obstacle` its intended `bool` return type. Then review the source diff and request a new controlled run. No BFS work is included here.
