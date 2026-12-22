# Phase 03.2.1.6 — Generated Needs Namespace Resolution

## Result and scope

The run 51001976890 error was caused by a stale crate identity in the shared AnTT proof file. The smallest correction is prepared locally:

```diff
- use Rattle.coordinate.crate.needs as needs
+ use Rattle.grid.crate.needs as needs
```

No proof declarations, contracts, runtime code, semantic predicates, tests, or build targets were changed. This correction is **not yet compiler-verified**. No commit, push, or workflow dispatch was performed for this phase.

## Exact root cause

The previously validated Coordinate crate and current Grid crate are separate Rattle crates in separate phases, with different Bazel target names:

| Evidence | Coordinate validation | Current Grid validation |
|---|---|---|
| Bazel library name | `coordinate` | `grid` |
| Bazel label | `//tests/rattlelab/coordinate:coordinate` | `//tests/rattlelab/grid:grid` / `:grid.dev` |
| Crate namespace | `Rattle.coordinate` | `Rattle.grid` |
| Generated needs import | `Rattle.coordinate.crate.needs` | `Rattle.grid.crate.needs` |

The accepted Coordinate source at run [50815348646](https://github.com/kacmazm/rattlelab/actions/runs/50815348646) had `rattle_library(name = "coordinate")`. Its proof import was correct for that crate. Later, Phase 03.2.1 combined the coordinate module and Grid module into one crate: current `engines/rattle/BUILD.bazel` declares `rattle_library(name = "grid")`, and `src/lib.rt` declares both `mod coordinate;` and `mod grid;`. Rattle module names remain `coordinate` and `grid`, while the crate identity used as the root of generated `needs` is now `grid`.

The proof names such as `coordinate-flat_index` remain correct: those identify functions under the `coordinate` source module. They do not determine the root crate namespace. The single namespace assumption in `proofs/Lib.antt` was the imported root `Rattle.coordinate`; it now follows the current target's crate name.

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
- **Current Grid `.dev` and full Grid validation:** both stage the current `engines/rattle` package and target the `grid` library. Both currently include `proofs/Lib.antt`; therefore both encounter the stale `Rattle.coordinate` root. The one-line correction is intended to resolve that shared namespace error in both workflows. Neither workflow is run in this phase.
- **Coordinate workflow file:** the old coordinate workflow still names `//tests/rattlelab/coordinate:coordinate`, while current source `BUILD.bazel` names only `grid`. It is a historical Coordinate workflow and is not made compatible with the combined Grid crate by this proof import change. Do not use it to validate current Grid source.

## Namespace audit

Audited `engines/rattle/proofs/Lib.antt` for crate-specific roots and generated-needs assumptions. The only imported generated namespace was the `Rattle.coordinate.crate.needs` line. All `needs.*` references are fields/types under the local `needs` alias, so changing this alias's root preserves the existing per-function proof identifiers and proof record contents. Arithmetic imports and `Rattle.core.specs.Lemmas.Auto` are upstream library imports, not RattleLab crate roots, and remain unchanged.

## Checks and remaining uncertainty

- The source diff is one import-path change. Existing five Grid predicates (`StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, `StorageUnchanged`) and the coordinate arithmetic lemma are unchanged.
- `git diff --check` passed. `bash scripts/test-grid-evidence.sh` passed all positive and negative Grid evidence-validator regression cases. These checks do not validate AnTT name resolution.
- No compiler run has tested `Rattle.grid.crate.needs`, so the fix remains an evidence-supported proposal until the `.dev` or full theorem action reaches later obligations.
- The function prefixes remain unconfirmed from run 51001976890 because name resolution failed before selection. A future authorized pilot should retain generated diagnostics and verify selection before interpreting any proof trial.

## Recommended next step

Review the one-line import change and the current source diff. After separate approval, run the existing focused Grid `.dev` pilot once. If it clears name resolution, record the selected functions and generated obligations. Keep the full Grid validation workflow as the final theorem/runtime acceptance gate; do not treat `.dev` success as a verified proof.
