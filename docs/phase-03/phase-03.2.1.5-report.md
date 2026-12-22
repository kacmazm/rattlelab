# Phase 03.2.1.5 — AnTT Layout Fix and Development Workflow Pilot

## Scope and status

This phase prepared the AnTT layout correction and separate manual Grid `.dev` pilot. Commit `1caa0d35681aadec973aed87080465d34a6b9d30` was pushed to `main`, and exactly one pilot run was dispatched: [run 51001976890](https://github.com/kacmazm/rattlelab/actions/runs/51001976890). It completed with failure in 2m54s. No compiler bootstrap, BFS implementation, or full Grid validation run occurred.

## AnTT import correction

Run [50995717931](https://github.com/kacmazm/rattlelab/actions/runs/50995717931) failed because `proofs/Lib.antt:27` placed a `from Prim.Native.Nat ...` import after proof declarations. The same parse diagnostic was printed for the Grid and Grid test theorem targets. AnTT requires imports at the top of their module, before declarations, fixity lines and blocks.

Moved all three late `from` imports (`Prim.Native.Nat`, `native.Nat`, and `std.Path`) to the start of the `mod proofs` body, before the generated-needs import, default tactic and proof declarations. The complete file was audited for other late `from` imports; the three imports now form the leading import section of that module.

Only import placement changed in `engines/rattle/proofs/Lib.antt`. Existing coordinate proof terms and the Grid arithmetic lemma are unchanged. No contracts, Rattle runtime source, test source, predicates, or verification settings changed. Run 51001976890 no longer reported the import parse/layout error and advanced to name resolution. This supports the layout correction, but no proof obligation was evaluated.

## Pinned `.dev` target and selector review

At pinned upstream commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`:

- `bazel/rules.bzl` `_add_dev` creates a manual `NAME.dev` target for proved `rattle_library` rules. The staged Grid crate uses `rattle_library(name = "grid", ...)`, so the exact target is `//tests/rattlelab/grid:grid.dev`.
- `bazel/dev.bzl` invokes the compiler's theorem step with `--trial`, forwards its arguments, and documents `--only PREFIX`.
- `compiler/cli/src/arguments.rt` documents `--only PREFIX` as selecting the named functions and those they use; its parser stores repeated `--only` arguments.
- `compiler/proving/prover/src/select.rt` implements prefix selection over AnTT function names; `compiler/proving/prover/src/code.rt` maps module paths to AnTT names. For the staged `grid` module and these methods, the planned prefixes are `grid-impl-Grid-is_obstacle` and `grid-impl-Grid-set_obstacle`.

These selectors are derived from pinned upstream naming rules and the current `src/grid.rt` module/method names. The run passed each `--only` argument to `.dev`, but the generated-needs import failed before selector evidence was emitted. Neither selector is confirmed to match a target function.

## Prepared workflow experiment

Added `.github/workflows/rattlelab-grid-dev.yml`, separate from and without edits to the existing full Grid workflow. It is manual-only (`workflow_dispatch`), uses Ubuntu 24.04 x86-64, a 30-minute timeout, `contents: read`, pinned action SHAs, the existing private vault secret and release asset, the pinned upstream commit, and Bazel 9.3.1. It does not invoke `bootstrap.sh` or use `--allow-holes`.

The job is prepared to:

1. Preflight runner architecture, AVX2, CPU, memory, swap and disk; start the existing resource sampler.
2. Retrieve the compiler from the private vault and verify both original archive/compiler SHA-256 values.
3. Fetch the pinned upstream checkout and stage only `engines/rattle/` into its Grid test package.
4. Measure dependency preparation with `bazel fetch //tests/rattlelab/grid:grid.dev`.
5. For each selector below, execute a cold `.dev` trial and then repeat the same command in the same runner session with the same selector-specific state directory:

```bash
bazel run //tests/rattlelab/grid:grid.dev -- --only grid-impl-Grid-is_obstacle
bazel run //tests/rattlelab/grid:grid.dev -- --only grid-impl-Grid-set_obstacle
```

The workflow records each command's stdout, stderr, exit status, elapsed seconds, Bazel BEP and compiler hashes before/after. Trial output may show open obligations. A zero `.dev` exit is explicitly not labelled theorem acceptance. The `.dev` state is placed under `$RUNNER_TEMP`, reused only between the paired cold/repeated calls in the same job, excluded from upload, and deleted before artifact upload. Nothing caches proof state between workflow runs.

The normal full Grid build and runtime-test workflow remains the final acceptance gate. It is unchanged. The development workflow does not run those acceptance tests or turn trial results into a verification claim.

## Actual pilot results — run 51001976890

- Vault retrieval, archive/compiler integrity, pinned source checkout, Bazel version, dependency preparation and evidence upload passed. Compiler SHA-256 remained `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` before/after all trials; archive SHA-256 was `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`.
- `bazel fetch //tests/rattlelab/grid:grid.dev` exited 0 in **45.255 s**.
- All four `.dev` invocations exited **1**, each with the same diagnostic at `proofs/Lib.antt:11`: `module Rattle.coordinate: not found ... neither this library's name nor that of a library that it declares as a dependency`.
- The former `from` import parse/layout diagnostic did **not** recur. The parser advanced beyond that issue. Grid contract and proof acceptance did not occur.
- The unresolved `Rattle.coordinate.crate.needs` import prevented proof processing, so no generated proof obligations or theorem outcomes were emitted. This is a name-resolution blocker, not a rejected mathematical proof. Runtime tests were not requested or run.
- The workflow passed each `--only` argument, but because failure happened before function selection, prefix-to-function matching was **not confirmed**.

| Selector | Trial | Exit code | Elapsed | Result |
|---|---|---:|---:|---|
| `grid-impl-Grid-is_obstacle` | cold | 1 | 94.040 s | unresolved `Rattle.coordinate` needs import |
| `grid-impl-Grid-is_obstacle` | repeated | 1 | 0.752 s | same early error; not an AnTT cache speed result |
| `grid-impl-Grid-set_obstacle` | cold | 1 | 1.614 s | same error; `.dev` Bazel target was already warm |
| `grid-impl-Grid-set_obstacle` | repeated | 1 | 0.728 s | same early error |

The first cold invocation ran 25 Bazel actions with a 91.78 s critical path. Later invocations reused the built `.dev` executable, then failed at the same early name-resolution check. The timing difference therefore shows Bazel action reuse and early failure; it does not measure useful AnTT proof-cache acceleration. Dependency preparation is reported separately above.

Resource sampler: 32 samples at 5-second intervals; 4 vCPUs; peak CPU 99.5% (3.98 vCPU equivalents); peak memory 5,321,478,144 bytes; minimum available memory 11,142,799,360 bytes; peak swap use 0; minimum available disk 89,420,300,288 bytes. Sanitized evidence was downloaded locally to `/tmp/rattlelab-grid-dev-51001976890/` for inspection.

The next investigation is the crate/module identity behind the generated-needs import. The diagnostic says `Rattle.coordinate` is neither a child visible to the Grid proof module nor the Grid library's name/dependency. This run does not establish the valid correction. Inspect pinned Bazel crate naming and the coordinate target dependency setup before changing source. Do not retry without separate approval.

## Cache and soundness boundary

Pinned upstream `docs/THREAT_MODEL.md` lists AnTT's kernel, elaborator, cache and Bazel/build caches in the trusted base. It warns that stale AnTT caches have accepted false statements in the past, including manually composed proof steps; it advises deleting stale checked files and step caches after library changes. The `.dev` target intentionally keeps a local theorem cache for iteration, so this experiment limits cache reuse to repeated calls within one ephemeral runner job, removes it before upload, and never uses it as final evidence. The full acceptance workflow remains separate and proof-bearing.

## Local checks and limitations

- `git diff --check` passed.
- The new workflow YAML parsed successfully, and `bash -n` passed for every embedded `run:` block.
- Static workflow review confirmed manual `workflow_dispatch` only, `contents: read` permissions, pinned action SHAs, no `--allow-holes`, no persistent proof cache, and no edits to the full Grid validation workflow.
- `bash scripts/test-grid-evidence.sh` passed all existing Grid evidence-validator regression cases. These are validator tests, not Rattle theorem tests.
- No compiler or AnTT execution occurred locally; the preserved compiler is a Linux x86-64 executable and is not invoked on macOS.
- The workflow completed; actual timings, diagnostics and exit codes are recorded above. Prefix matching and proof obligations remain unevaluated.
- The complete previous failed-run artifact remains locally ignored at `research/artifacts/grid-validation-50995717931/`.
- Passing local syntax and validator checks cannot establish that AnTT accepts the import layout, that either prefix selects the intended obligations, or that any Grid theorem is proved.

## Next step

No further workflow was triggered. Any source correction or subsequent `.dev` experiment requires review and separate authorization. Do not call any `.dev` result a proof. Any later full validation needs its own explicit authorization and must use the unchanged full Grid acceptance workflow.
