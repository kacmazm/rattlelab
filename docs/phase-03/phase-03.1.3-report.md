# Phase 03.1.3 — AnTT Proof Name Resolution & Root Cause Analysis

## Outcome

The second coordinate validation failed before any of the three coordinate proof bodies could be checked. Its diagnostics identify the proof-obligation names as `impl-Coordinate-is_in_bounds-needs`, `impl-GridDimensions-is_valid-needs`, and `flat_index-needs`; the names are consistent with the pinned compiler's obligation-generation code and with Rattle's method naming convention. The proof module imported the generated `needs` module without supplying its level parameter, even though the importing module binds `𝓁`.

I made the evidence-supported one-line correction in `engines/rattle/proofs/Lib.antt`: the import now explicitly instantiates `Rattle.coordinate.crate.needs {𝓁}`. This has **not** been compiled or theorem-checked. The source-level diagnosis is strongly supported by multiple working upstream files, but only a later approved Linux validation can establish whether this correction resolves the three names and whether any arithmetic proof succeeds.

No workflow was dispatched, no compiler was rebuilt, and no commit or push was made.

## First versus second validation

| Evidence | First attempt (`50643666162`) | Second attempt (`50673072742`) |
|---|---|---|
| Main failure | Three duplicate level-parameter declarations (`𝓁` already in scope) in the proof source | Three unresolved names in `Rattle.coordinate.crate.needs` |
| Duplicate binder errors | Present | Eliminated after removing inner binders |
| Coordinate theorem actions | Failed | Both `coordinate` and `coordinate.tests` actions failed |
| Runtime tests | Not run | Skipped because proof-bearing build failed |
| Mathematical obligations | Not reached | Still not reached; proof bodies were blocked at name resolution |

The second run had 14 successful dependency theorem actions and two failed coordinate theorem actions. It ran on the public Ubuntu 24.04.5 x86-64 runner with 4 vCPUs and AVX2. It completed in about 12m53s; the proof-bearing build took 687.998s. The artifact and compiler hashes matched before and after. The earlier report contains the complete runner/resource data and run provenance: [phase-03.1.2-report.md](phase-03.1.2-report.md).

The failure was not evidence of RAM, CPU, swap, disk, or compiler bootstrap failure. Those earlier resource readings showed headroom; the compiler reached the proof declarations and emitted source-level name-resolution errors.

## Diagnostic evidence and generated obligations

The sanitized local evidence is preserved under `research/artifacts/coordinate-validation-50673072742/` (ignored by Git). In particular:

- `bazel-build.stderr` contains both failed theorem action diagnostics.
- `proof-action-summary.json` records the action outcomes.
- `bazel-build-events.json` retains the structured build-event evidence.
- `coordinate-build-result.txt`, `source-provenance.log`, and `artifact-verification.log` record the run result and provenance.

Both failed actions report that module `Rattle.coordinate.crate.needs` has no nameable declaration for each of the three requested symbols. The same names appear at the corresponding declarations in `proofs/Lib.antt`. The diagnostic does **not** prove that the obligation names themselves are misspelled; it reports resolution from the current import context.

The generated `needs` module was not included in the downloaded artifact, so there is no generated declaration file to inspect. The pinned compiler source does confirm how names are formed:

- `research/upstream/rattle/compiler/proving/proof-terms/src/builder/declarations.rt`, `needs_type()`, builds a generated obligation name by appending `-needs` to the function/method name and addresses it through the generated needs module.
- `research/upstream/rattle/compiler/proving/prover/src/generated/answers.rt` forms goal names from the function name plus the goal suffix and defines them in the generated needs module.
- `research/upstream/rattle/compiler/proving/goals/src/library.rt` maps the needs library to `Rattle.<crate>.crate.needs`.

The CLI source documents `theorem ROOT`, `--only PREFIX`, and `--trial` (`research/upstream/rattle/compiler/cli/src/arguments.rt`). It does not document a generated-needs dump flag. The prover constructs the needs module in memory; the available run artifacts did not preserve that module. I found no evidence for a supported Bazel flag that exports it, and do not recommend inventing one. A later approved Linux run can use the official documented theorem facilities, but first the actual Bazel rule's argument forwarding must be checked before proposing an exact invocation.

## Upstream conventions and root cause

The closest direct example is `research/upstream/rattle/library/core/tests/operators/proofs/Lib.antt`:

```text
mod proofs {𝓁} ⦃this_target : ThisTarget⦄ where
use Rattle.operators.crate.needs {𝓁} as needs
```

It has the same module-level level binder and imports that crate's generated `needs` module with `{𝓁}`. The upstream proof then references a generated obligation through `needs`.

Further corroborating working examples include:

- `research/upstream/rattle/library/arena/tests/scoped/proofs/Lib.antt`: module-level `𝓁`, followed by `use Rattle.scoped.crate.needs {𝓁} as needs`.
- `research/upstream/rattle/library/std/tests/porting/proofs/Lib.antt`: module-level `𝓁`, followed by `use Rattle.porting.crate.needs {𝓁} as needs` and a proof declaration referring to `needs.appended_by_hand-returns-goal`.
- `research/upstream/rattle/tests/arrays/lengths/proofs/Lib.antt`: a different pattern, where the module has no shared `𝓁` binder and imports `needs` without `{𝓁}`; its proof declarations bind their own level parameters. This contrast shows why the two patterns should not be mixed.

The RattleLab file used the first pattern's module-level `𝓁` binder, but the second pattern's uninstantiated `needs` import. The specific mismatch is therefore the missing `{𝓁}` on the `needs` import. The proof declarations already apply `{𝓁}` to their obligation types, so their spelling and level instantiation are consistent with the generated-name construction. The confirmed source mismatch is import instantiation; actual compiler confirmation remains pending.

| Hypothesis | Finding |
|---|---|
| Incorrect generated spelling | Not supported. Compiler generation appends `-needs`; names shown by the compiler match the source declarations and method names. |
| Incorrect impl method naming | Not supported by current evidence. Compiler diagnostics and generated-name code use the expected `impl-<Type>-<method>` form. |
| Incorrect crate/module path | Not supported. The compiler maps the generated needs module to `Rattle.<crate>.crate.needs`, matching the current path and diagnostics. |
| Visibility restriction | No evidence of a visibility error; upstream uses the same generated module path for explicit needs references. The failing import's level instantiation explains why those names are not nameable. |
| Proof declaration structure | Duplicate binders were removed in the second attempt. Current module-level binder and explicit obligation binders correspond to upstream practice; the import was inconsistent. |
| Missing/differently generated obligations | Not supported as the cause. Both coordinate theorem actions report the expected generated names. The generated module itself is unavailable for direct inspection. |
| Crate/Bazel target configuration | Not implicated by the diagnostics. The target analyzed, contract checking ran, and theorem actions reached the proof file. |

## Minimal correction

Changed only:

```diff
- use Rattle.coordinate.crate.needs as needs
+ use Rattle.coordinate.crate.needs {𝓁} as needs
```

No proof term, contract, runtime behavior, test, target, workflow, or verification setting was changed. This correction follows the pinned upstream examples above. It remains a proposed correction until the Rattle compiler accepts it on Linux.

## Compiler artifact continuity

The local preserved compiler archive and extracted executable were re-hashed:

| File | SHA-256 | Expected | Result |
|---|---|---|---|
| `research/artifacts/rattle-bootstrap-50604173564.zip` | `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` | same | Match |
| `research/artifacts/rattle-bootstrap-50604173564/rattle` | `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` | same | Match |

The archive remains local and is excluded from Git. Its upstream Actions artifact expires on 2026-12-27. Recommended continuity plan:

1. Keep the existing verified local archive as the current recovery copy; maintain a second encrypted, access-restricted offline backup under the user's control.
2. Record both hashes, upstream commit, bootstrap run, license/NOTICE material, and a file inventory alongside any backup. Re-check hashes after copying and before use.
3. For GitHub Actions after expiration, use a private, access-controlled storage location only after separately reviewing its cost, retention, licensing/redistribution terms, and token scope. Retrieve via a narrowly scoped secret, verify SHA-256 before extraction, and never print credentials.
4. Do not place compiler binaries in Git history, public artifacts, or a release without separate approval. The local archive and hash do not establish portability to other hosts; reuse has only been validated in the prior Linux runner experiment.

## Local validation and remaining proof work

- `git diff --check`: passed.
- Upstream checkout still resolves to pinned commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`.
- Archive and compiler SHA-256 checks: matched the recorded values above.
- No local Rattle compiler validation was possible: the available compiler is a Linux x86-64 executable and the current Mac cannot execute it natively. No workflow was run.

Still unverified are all mathematical obligations in the coordinate crate: valid-dimension bounds, coordinate bounds, integer conversions, multiplication/addition overflow, flat-index range, `None` behavior for invalid inputs, and whether the current `grind` terms discharge their contracts. No runtime tests ran in either failed remote attempt. There is no claim of a proved property.

## Proposed next validation

After review, authorize one narrow manual Linux validation of the corrected proof target using the existing verified compiler artifact and pinned upstream source. Preserve compiler hashes before/after, sanitized diagnostics, and structured theorem action results. First confirm the import now resolves; only then interpret any remaining arithmetic proof diagnostics. Run coordinate runtime tests only if proof-bearing build succeeds. Do not bootstrap the compiler or automatically retry.

The earlier failed experiments remain part of the record and must not be rewritten as successful results. BFS implementation remains out of scope until this coordinate foundation has actual accepted theorem evidence.
