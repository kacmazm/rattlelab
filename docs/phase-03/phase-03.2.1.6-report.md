# Phase 03.2.1.6 — Generated Needs Namespace Resolution

## Result and scope

Run 51005340168 confirms the stale crate identity was the cause of the run 51001976890 needs-import error. The smallest correction was committed as `7a2454e7e3c35afe79a8493620c132b347ff9a73`:

```diff
- use Rattle.coordinate.crate.needs as needs
+ use Rattle.grid.crate.needs as needs
```

No proof declarations, contracts, runtime code, semantic predicates, tests, or build targets changed. The generated-needs path now resolves and both selectors reached their intended functions. The `.dev` run failed on later theorem obligations; no full theorem verdict or runtime tests were produced. Exactly one workflow was dispatched; there was no retry or compiler bootstrap.

## Exact root cause

The previously validated Coordinate crate and current Grid crate are separate Rattle crates in separate phases, with different Bazel target names:

| Evidence | Coordinate validation | Current Grid validation |
|---|---|---|
| Bazel library name | `coordinate` | `grid` |
| Bazel label | `//tests/rattlelab/coordinate:coordinate` | `//tests/rattlelab/grid:grid` / `:grid.dev` |
| Crate namespace | `Rattle.coordinate` | `Rattle.grid` |
| Generated needs import | `Rattle.coordinate.crate.needs` | `Rattle.grid.crate.needs` |

The accepted Coordinate source at run [50815348646](https://github.com/kacmazm/rattlelab/actions/runs/50815348646) had `rattle_library(name = "coordinate")`. Its proof import was correct for that crate. Later, Phase 03.2.1 combined the coordinate module and Grid module into one crate: current `engines/rattle/BUILD.bazel` declares `rattle_library(name = "grid")`, and `src/lib.rt` declares both `mod coordinate;` and `mod grid;`. Rattle module names remain `coordinate` and `grid`, while the crate identity used as the root of generated `needs` is now `grid`.

The proof names such as `coordinate-flat_index` remain correct: those identify functions under the `coordinate` source module. They do not determine the root crate namespace. The single namespace assumption in `proofs/Lib.antt` was the imported root `Rattle.coordinate`; changing it to `Rattle.grid` cleared that name-resolution error in the current Grid target.

## Pinned upstream basis

All references below are from pristine upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`.

- `bazel/proofs.bzl:66-68` defines `crate_name(ctx)` as the Bazel target name before a helper suffix. `crate_words` at `:86-90` passes this as `--crate-name`.
- `compiler/proving/statements/src/names.rt:32-43` constructs generated statement library paths under `Rattle.<crate>`; its private-contract path is `Rattle.<crate>.crate.contracts`.
- `compiler/proving/goals/src/library.rt:52-75` defines `Library::Needs.path(krate)` as `Rattle.<crate>.crate.needs`. `compiler/proving/prover/src/theorem.rt:704-707` adds that generated module, and `compiler/proving/proof-terms/src/builder/declarations.rt:264-268` obtains a declaration's needs type from it.
- Upstream proofs consistently name the root from the owning crate target: `tests/arrays/lengths/BUILD.bazel:6-9` names crate `lengths`, and `tests/arrays/lengths/proofs/Lib.antt:6` imports `Rattle.lengths.crate.needs`; `tests/programs/separate/a/BUILD.bazel:6-8` names crate `a`, and its proof file at `tests/programs/separate/a/proofs/Lib.antt:7` imports `Rattle.a.crate.needs`.
- Other multi-file proof examples use one crate-root import across files, for example `examples/exprc/proofs/Elf.antt:11` imports `Rattle.exprc.crate.needs`; this supports the rule that a crate's modules share the crate-level generated namespace.
- The pinned `bazel/dev.bzl` invokes the theorem trial using the target's configured crate name. `.dev` does not establish a different crate identity.

## Scope of the correction

- **Previously verified Coordinate result:** run 50815348646 checked a historical source revision where the library was named `coordinate`; that successful evidence is unchanged. The local import edit does not rewrite or invalidate historical run evidence. If the exact old Coordinate crate were rebuilt, it would need `Rattle.coordinate.crate.needs`.
- **Current Grid `.dev` and full Grid validation:** both stage the current `engines/rattle` package and target the `grid` library. Both include `proofs/Lib.antt`. Run 51005340168 confirms that the one-line correction resolves the generated-needs namespace in `.dev`; the full Grid theorem workflow remains unrun and is still the acceptance gate.
- **Coordinate workflow file:** the old coordinate workflow still names `//tests/rattlelab/coordinate:coordinate`, while current source `BUILD.bazel` names only `grid`. It is a historical Coordinate workflow and is not made compatible with the combined Grid crate by this proof import change. Do not use it to validate current Grid source.

## Namespace audit

Audited `engines/rattle/proofs/Lib.antt` for crate-specific roots and generated-needs assumptions. The only imported generated namespace was the `Rattle.coordinate.crate.needs` line. All `needs.*` references are fields/types under the local `needs` alias, so changing this alias's root preserves the existing per-function proof identifiers and proof record contents. Arithmetic imports and `Rattle.core.specs.Lemmas.Auto` are upstream library imports, not RattleLab crate roots, and remain unchanged.

## Checks and remaining uncertainty

- The source diff is one import-path change. Existing five Grid predicates (`StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, `StorageUnchanged`) and the coordinate arithmetic lemma are unchanged.
- `git diff --check` passed. `bash scripts/test-grid-evidence.sh` passed all positive and negative Grid evidence-validator regression cases. These checks do not validate AnTT name resolution.
- Run 51005340168 tested `Rattle.grid.crate.needs`; that import resolved. Both selectors were confirmed by function-specific compiler diagnostics. The generated proof goals listed below remain unresolved.
- The compiler also exposed a type mismatch in `grid-row-major-index-below-cell-count` at its `expanded_row` lemma. This source was not edited in this phase.

## Actual `.dev` pilot — run 51005340168

Run URL: [https://github.com/kacmazm/rattlelab/actions/runs/51005340168](https://github.com/kacmazm/rattlelab/actions/runs/51005340168). Source commit: `7a2454e7e3c35afe79a8493620c132b347ff9a73`. The job completed as failure after **159 seconds**. Vault retrieval and archive/compiler hash checks passed; compiler hash before and after every trial was `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Pinned upstream and Bazel 9.3.1 checks passed.

Dependency preparation exited 0 in **33.781 s**. Each trial exited **1**:

| Selector | Trial | Exit | Elapsed | Result |
|---|---|---:|---:|---|
| `grid-impl-Grid-is_obstacle` | cold | 1 | 105.090 s | Matched; function goal diagnostics emitted |
| `grid-impl-Grid-is_obstacle` | repeated | 1 | 0.869 s | Same diagnostics; Bazel/dev state reused |
| `grid-impl-Grid-set_obstacle` | cold | 1 | 1.994 s | Matched; function goal diagnostics emitted |
| `grid-impl-Grid-set_obstacle` | repeated | 1 | 0.777 s | Same diagnostics; Bazel/dev state reused |

The namespace error is absent. The diagnostics explicitly name both selected functions and list their generated goals, confirming both `--only` prefixes selected the intended functions.

### Global arithmetic lemma diagnostic

At `proofs/Lib.antt:43`, `grid-row-major-index-below-cell-count` has an `expanded_row` type mismatch:

```text
expected type `(row + 1) * width ≡ row * width + width`,
but this has type `(row + 1) * width ≡ row * width + 1 * width`
```

The term is `add-mul row 1 width`. The diagnostic notes that `omega` may prove the expected statement, but the current term's inferred equality does not match its annotation. This is a type-check error for the helper lemma, not a failed Grid contract proof. No correction was made here.

### Selected `is_obstacle` goals

The compiler reported `grid-impl-Grid-is_obstacle has goals that its tactic doesn't prove`, at `src/grid.rt:44`:

- `returns-in-None-clause-unnamed-3`, source line 54.
- `returns-then-index-len-clause-unnamed-3`, source line 61.
- `returns`, source line 63.
- `returns-clause-unnamed-2`, source line 63.
- `returns-clause-unnamed-3`, source line 63.

The diagnostics included known call, bounds/range, `flat_index`, index/length and element-value context. These five generated goals were not discharged by the current tactic.

### Selected `set_obstacle` goals

The compiler reported `grid-impl-Grid-set_obstacle has goals that its tactic doesn't prove`, at `src/grid.rt:68`:

- `returns`, source line 93: invalid coordinates imply `result ≡ false`.
- `returns-clause-unnamed-4`, source line 93: successful result implies the `CellUpdated` semantic predicate.

The diagnostics included old/new vector models, index range, mutable-slice values, `set` result and returned-self context. These two goals were not discharged by the current tactic.

The `.dev` tool did not create a final theorem verdict. These are unresolved trial obligations, not evidence that other properties were accepted. Runtime tests are not part of `.dev` and did not run.

Resource sampler: 32 samples at 5-second intervals; 4 vCPUs; peak CPU 99.7% (3.99 vCPU equivalents); peak memory 5,097,398,272 bytes; minimum available memory 11,662,913,536 bytes; peak swap use 0; minimum free disk 85,980,602,368 bytes. Sanitized artifact was inspected locally under `/tmp/rattlelab-grid-dev-51005340168/`.

## Recommended next step

The crate namespace correction is confirmed. Next, investigate the `expanded_row` equality type mismatch and the seven reported generated goals without weakening contracts. No further run is authorized by this report. Keep the full Grid validation workflow as the final theorem/runtime acceptance gate; do not treat `.dev` success as a verified proof.
