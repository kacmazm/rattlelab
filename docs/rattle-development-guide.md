# Rattle and AnTT Development Guide

This is the project memory for RattleLab's Rattle and AnTT work. Read it before creating or changing any `.rt`, `.antt`, Rattle Bazel target, or Rattle validation workflow. Update it after **every** validation run, whether it passes, fails, times out, or is rejected by an evidence validator. Preserve the run's actual evidence and mark each correction as verified or unverified.

## Scope and evidence labels

The source reference used here is the pristine upstream checkout at commit `3237c1496bb7566637d2bacf51c67d8c984d4e56` in `research/upstream/rattle`.

- **Compiler verified** means a Rattle/AnTT theorem action succeeded on the pinned compiler and the exact source revision is recorded. A successful test is separate evidence.
- **Locally checked** means static inspection, a script, or regression test passed locally; it does not mean Rattle accepted a contract or proof.
- **Unverified proposal** means the source change follows upstream conventions but has not yet been checked by the Rattle compiler.
- **Not evaluated** means an earlier error prevented the relevant checker phase from reaching that obligation.

Do not turn missing diagnostics into a success claim. Require structured Bazel evidence for the exact target, successful Rattle theorem actions, matching compiler hashes, and runtime test evidence where applicable. A runtime test does not prove a universal property.

## Current verified state

### Coordinate foundation

Phase 03.1 completed in run [50815348646](https://github.com/kacmazm/rattlelab/actions/runs/50815348646). The checked coordinate crate's theorem actions and its selected runtime test target passed. The accepted generated `flat_index` obligations were `returns-then-not-is_in_bounds`, `cast-row`, `cast-col`, `cast-width`, `overflow_mul-result`, and `overflow_add-result`; each was discharged with `grind`. This evidence applies to the coordinate source at that run's commit, not later Grid source or general BFS properties.

Grid validation runs [50895161964](https://github.com/kacmazm/rattlelab/actions/runs/50895161964), [50899351893](https://github.com/kacmazm/rattlelab/actions/runs/50899351893), and [50995717931](https://github.com/kacmazm/rattlelab/actions/runs/50995717931) failed before Grid semantic proof obligations and runtime tests. Run `50995717931` checked commit `483d6172c3190bd7294653402069c4792ac6eeda`: its five RefValue/MutValue projection diagnostics did not recur, but AnTT stopped on `proofs/Lib.antt:27`, where a `from` import followed declarations. The subsequent focused `.dev` pilot is recorded below. Grid properties remain unverified.

### Latest validation record

- Run [51005340168](https://github.com/kacmazm/rattlelab/actions/runs/51005340168), workflow `RattleLab Grid Development Trial`, source `7a2454e7e3c35afe79a8493620c132b347ff9a73`; completed with failure after 159s. The needs import changed to `Rattle.grid`; no full Grid workflow was changed or run.
- Vault/source/Bazel checks passed. Archive SHA-256: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler before/after every trial: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Dependency preparation exited 0 in 33.781s.
- All four trials exited 1. `grid-impl-Grid-is_obstacle`: cold 105.090s, repeated 0.869s. `grid-impl-Grid-set_obstacle`: cold 1.994s, repeated 0.777s. Diagnostics name both functions and list generated goals, confirming both selectors matched. The `Rattle.coordinate` namespace error disappeared.
- `is_obstacle` unresolved goals: `returns-in-None-clause-unnamed-3` (source line 54), `returns-then-index-len-clause-unnamed-3` (61), `returns` (63), `returns-clause-unnamed-2` (63), and `returns-clause-unnamed-3` (63). `set_obstacle` unresolved goals: `returns` and `returns-clause-unnamed-4` (93). These are `.dev` trial diagnostics, not a final theorem verdict. Runtime did not run.
- The global `expanded_row` helper at `proofs/Lib.antt:43` had an exact type mismatch: expected `(row + 1) * width ≡ row * width + width`, got `(row + 1) * width ≡ row * width + 1 * width` from `add-mul row 1 width`. Phase 03.2.1.7 composes that equality with `one-mul width` under addition; the local correction is unverified.
- Resource samples: 32 at 5-second intervals; 4 vCPUs; peak CPU 99.7% (3.99 vCPU equivalents); peak memory 5,097,398,272 bytes; minimum available RAM 11,662,913,536 bytes; swap peak 0; minimum free disk 85,980,602,368 bytes. Sanitized artifact inspected at `/tmp/rattlelab-grid-dev-51005340168/`.

- Run [51001976890](https://github.com/kacmazm/rattlelab/actions/runs/51001976890), workflow `RattleLab Grid Development Trial`, source `1caa0d35681aadec973aed87080465d34a6b9d30`; completed with failure in 2m54s. This was the only `.dev` pilot dispatch. The original full Grid validation workflow was not changed or run.
- Vault retrieval and archive/compiler SHA-256 checks passed. Archive: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler before/after: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Pinned upstream checkout and Bazel 9.3.1 check passed.
- Dependency preparation exited 0 in 45.255s. All four `.dev` invocations exited 1: `is_obstacle` cold 94.040s, repeated 0.752s; `set_obstacle` cold 1.614s, repeated 0.728s. Every invocation reported unresolved `Rattle.coordinate.crate.needs` at `proofs/Lib.antt:11` (`Rattle.coordinate` is not in scope, this library's name, or a declared dependency).
- The prior `from` import parse/layout error did not recur. The compiler advanced to name resolution. No theorem obligations were emitted, and the `--only` selectors were not confirmed to match functions because name resolution failed first. `.dev` failure is not a mathematical proof rejection. Runtime tests were not run.
- The faster repeated calls are not a useful AnTT cache measurement: the first call built the `.dev` target (25 Bazel actions; 91.78s critical path), while later invocations reused the Bazel-built executable and failed at the same early import. Do not infer proof-cache speed from these timings.
- Resource samples: 32 at 5-second intervals; 4 vCPUs; peak CPU 99.5% (3.98 vCPU equivalents); peak memory 5,321,478,144 bytes; minimum available RAM 11,142,799,360 bytes; swap peak 0; minimum free disk 89,420,300,288 bytes. Sanitized artifact inspected locally at `/tmp/rattlelab-grid-dev-51001976890/`.

- Run [50995717931](https://github.com/kacmazm/rattlelab/actions/runs/50995717931), `workflow_dispatch`, source `483d6172c3190bd7294653402069c4792ac6eeda`; completed with failure in 13m0s.
- Vault retrieval, both SHA-256 checks, pinned upstream checkout, Bazel 9.3.1 dependency preparation, and Grid evidence-validator regressions passed. Archive SHA-256: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler before/after: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.
- The five RefValue/MutValue diagnostics did not recur. Grid theorem build failed after 719.713s because `proofs/Lib.antt:27` placed the arithmetic `from` import after declarations. No Grid semantic obligation was evaluated; runtime tests were skipped. Full diagnostic is in ignored local artifact `research/artifacts/grid-validation-50995717931/` and the Phase 03.2.1.4 report.
- Resource samples (154, 5-second interval): 4 vCPU, peak CPU 100%, peak memory 10,269,937,664 bytes, minimum available memory 6,490,382,336 bytes, 3 GiB swap with 86,016 bytes peak use, and minimum available disk 80,635,375,616 bytes. Resource pressure is not established as the failure cause.
- The import-order correction was accepted far enough for the compiler to report the later needs import error in run `51001976890`; it is not evidence that Grid contracts/proofs are accepted. The complete run analysis is in `docs/phase-03/phase-03.2.1.5-report.md`.

## Error and correction ledger

### RattleLab coordinate proof history

| Observed error / run | Root cause and correction | Upstream basis | Verification status |
|---|---|---|---|
| Three `level parameter 𝓁 is already in scope` errors, run `50643666162` | The proof module and each proof declaration both bound `𝓁`. The declarations were adjusted while retaining the level argument where required. | `docs/GUIDE.md`, `docs/REFERENCE.md`; `tests/arrays/lengths/proofs/Lib.antt`; `tests/programs/separate/a/proofs/Lib.antt`. | The duplicate-binder errors disappeared in later runs. This was not by itself proof success. |
| Three `needs.*-needs` names could not be named, runs `50673072742`, `50793823305`, `50798158139` | First hypotheses about level-parameter placement were insufficient. Adding `{𝓁}` to the needs import did not fix it. The actual generated names included the source module path: `coordinate-...`. The declarations were renamed with this prefix. | `compiler/proving/statements/src/names.rt`; `compiler/proving/proof-terms/src/builder/declarations.rt`; `tests/programs/allowing/jumping/src/main.rt` and `proofs/Nth.antt`. | **Compiler verified** by run `50803902644`: the three name-resolution failures disappeared and AnTT reached the six missing `flat_index` proof fields. |
| `needs.coordinate-flat_index-needs` reported six missing fields, run `50803902644` | The handwritten proof record supplied only `returns`; generated contract obligations also require explicit record fields. Added the six reported fields, each with an explicit `grind` term. | Conditional-return pattern in `examples/zlib/zip/proofs/Lib.antt`; overflow proof records in `examples/zlib/format/proofs/Huffman.antt` and `examples/zlib/blocks/proofs/Wide.antt`; cast examples in `library/core/proofs/Values/Text/Counting.antt`. | **Compiler verified** in `50808617775` at theorem-action level; the workflow initially misclassified Bazel evidence, then validator was fixed and final successful run `50815348646` verified theorem and tests. See reports for exact evidence. |
| Bazel success was rejected because validator expected `.finished.exitCode.code == 0`, run `50808617775` | Bazel 9.3.1 emitted `finished.exitCode.name = "SUCCESS"` and no numeric `code`. The validators were updated to accept either valid success representation while rejecting contradictory, missing, malformed, or failed evidence. | Preserved Bazel BEP from `50808617775`; local validator regression tests. | Validator fix **locally checked** and then **validated in successful run** `50815348646`. Regression coverage includes `SUCCESS`, numeric 0, failed build/action, missing theorem/test evidence, changed hashes, malformed/missing BEP and contradictory status. |

### Grid source and contract history

| Observed error / run | Root cause and correction | Upstream basis | Verification status |
|---|---|---|---|
| Unsupported `Vec::at` / `at_mut` and missing `set_obstacle -> bool`, diagnostics preceding run `50890791748` | Use supported indexing and mutable indexing syntax (`vec[index]`, `vec[index] = value`), retain explicit bounds checks immediately before access, and state the runtime return type. | `library/core/src/ops/index.rt`; `library/alloc/src/vec/bounds.rt`; Vec definitions and indexing implementations under `library/third_party/rust/alloc/src/vec/`. | The later run did not repeat these diagnostics, but failed elsewhere; absence alone is not full compile verification. Current indexing remains unverified as part of Grid. |
| `Prim.Native.Nat` has no `◌≡◌`, run `50890791748` | Equality was imported from the wrong module. Keep natural numbers/arithmetic from `Prim.Native.Nat`; import equality from `std.Path`. | `tests/prover/facts/specs/Lib.antt:4-11`; pinned `std.Path` equality imports in upstream specs. | The diagnostic disappeared in run `50895161964`; the Grid target still failed later. |
| Six ownership errors saying values without `Drop` were lost, run `50890791748` | `Grid` owns a vector and test expressions own `Grid`/`Option<Grid>`. Added `#[derive(Drop)]`; did not add a no-op destructor or remove tests. | `library/core/src/ops.rt:49-85`; Vec declaration/Drop in `library/third_party/rust/alloc/src/vec.rt`; owning examples `library/std/src/net/dns/message.rt:32-45`, `library/std/src/thread/ending.rt:53-58`, `tests/arrays/owned/src/main.rt:6-14`. | The six errors did not recur in `50895161964`. This is evidence those diagnostics were cleared, not evidence the whole target passed. |
| `Grid` not in scope in contract binders, run `50895161964` | Contracts in an impl use `Self` as the logical self type; changed `(grid : Grid)` to `(grid : Self)`. | `tests/prover/clause_names/src/lib.rt:11-16` uses `(other : Self)` in a method contract. | **Unverified proposal** for this static constructor contract; only a later compiler run can confirm the exact constructor model. |
| `bool` not in scope; compiler suggested `Bool`, run `50895161964` | A contract binder describes a mathematical proposition/value and must use logical `Bool`. | `library/core/src/cmp/scalars.rt:114-130` uses `(it : Bool)` for runtime `Result<bool, bool>` and `Option<bool>` results. | **Unverified proposal** in Grid. |
| `!coordinate.is_in_bounds` parsed as an unknown `!coordinate`, plus `Coordinate` model lacked `is_in_bounds`, run `50895161964` | Runtime method syntax and `!` are not the appropriate logical model expression. Use `¬ (specs.InBounds row col width height)` and `specs.InBounds` directly. | Logical negation examples: `tests/prover/claims/rows/src/main.rt:7,13`; local predicate `engines/rattle/specs/Lib.antt:17-18`; accepted coordinate contract `engines/rattle/src/coordinate.rt:17`. | **Unverified proposal** in Grid. This states the mathematical bounds predicate; the implementation-to-contract implication still needs checker evidence. |
| `expected an expression` at `.occupied.len()` in the contract, run `50895161964` | A contract should use the Vec mathematical model, not a runtime method call on the old/new state projection. Replaced with `length self.new.occupied ≡ length self.old.occupied`. | Vec's `Owns` declaration gives `ghost Value = { List T }` in `library/third_party/rust/alloc/src/vec.rt:65-69`; Vec `len` is specified as `length self.now` at `:417-418`; list-state examples in `library/alloc/src/vec/gap.rt:128-134`. | **Unverified proposal**. The generated Grid field projections must be checked. |
| `.now projects from a record` on `Vec-Value`, twice, run `50895161964` | A Vec field's projected logical value is already its list model; `.now` incorrectly treats that list as a state record. Removed `.now` for constructor/read/update semantic predicates. | Same Vec `Owns::Value` definition and old/new list-state examples above. | **Unverified proposal** for Grid until remote contract checking succeeds. |
| RefValue/MutValue reports no `dimensions` field, five errors in run `50899351893` | Contract `self` for `&self` is a reference-state record with field `now`; for `&mut self` it is a mutable-state record with fields `old` and `new`. The proposal used `self.dimensions` without selecting a state. | `library/core/tests/keyed_once/src/lib.rt:68,77` uses `self.now.bytes`; `library/std/src/collections/focus.rt:92` uses `self.now.key`; `library/std/src/collections/hash_map/slots.rt:129,141` uses `self.old` / `self.new`. | Applied in Phase 03.2.1.4. Run `50995717931` did not report the five projection errors again, but the Grid theorem build stopped at a later AnTT import-order parse error. This is evidence the reported diagnostics disappeared, not full contract/proof verification. |
| `from` import appears below declarations, run `50995717931` | Moved the three arithmetic/equality imports in `proofs/Lib.antt` to the beginning of the `mod proofs` body, before the generated-needs import, default tactic and proof declarations. Audited the rest of the file: all `from` imports are in this leading import block. | Exact pinned diagnostic from `research/artifacts/grid-validation-50995717931/rattlelab-grid-50995717931/grid-build.stderr`; pinned proof layout examples and Rattle guide. | The parse/layout error did not recur in `.dev` run `51001976890`; AnTT advanced to name resolution. This confirms that diagnostic was cleared, but no Grid proof was evaluated. |
| `Rattle.coordinate.crate.needs` is unresolved, run `51001976890` | Historical Coordinate crate was named `coordinate`; current merged crate is named `grid`. Changed only the generated-needs root to `Rattle.grid`. | Pinned `bazel/proofs.bzl:66-90`, `compiler/proving/goals/src/library.rt:52-75`, and upstream crate-target/proof import pairs. | **Compiler verified at name-resolution level** in run `51005340168`: namespace error disappeared and selected function diagnostics followed. The Grid goals remain unresolved; there is no final theorem verdict. |
| `expanded_row` expected-type mismatch, run `51005340168` | `add-mul row 1 width` has equality with `1 * width` on the right, while the annotation expects `width`. The local correction composes it with `ap (λ n. row * width + n) (one-mul width)`. | `library/std/proofs/Collections/HashTable/Bytes.antt:24,114` imports/uses `one-mul`; equality composition by `∙` and `ap` occurs in `examples/chunks/proofs/Halves.antt:35,104`. | **Unverified local correction** prepared in Phase 03.2.1.7; no compiler check has run. |

The nine-diagnostic mapping is in [phase-03.2.1.3-report.md](phase-03.2.1.3-report.md); Phases 03.2.1.4 through 03.2.1.6 record follow-up evidence. The five predicates remain in `engines/rattle/specs/Lib.antt`: `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, and `StorageUnchanged`. Run `51005340168` confirmed the `Rattle.grid` needs namespace and exposed seven unresolved goals; these are recorded in the latest run section. The Grid theorem verdict remains unverified. Do not remove or weaken predicates to get a build through.

### Build and workflow errors

These were infrastructure or evidence issues, not Rattle language results:

| Error | Correction / lesson | Status |
|---|---|---|
| GitHub resolution failed from the Codex shell | User cloned upstream locally; subsequent research used the pinned local checkout. No DNS setting was changed. | Resolved for local source research. |
| GNU `df` rejected `-P` combined with `--output` on the runner | Use compatible `df -B1 --output=avail` and parse only the numeric row, excluding the header. | Applied in the bootstrap workflow; historical failure remains recorded. |
| Runner could not create `/mnt/rattle-work` | Use a writable workspace below `$RUNNER_TEMP`, then measure capacity on the workspace filesystem. | Applied to bootstrap workflow; historical failure remains recorded. |
| `gh api` rejected `--output` | Use supported `gh api ... > "$archive"` redirection while keeping token values out of output. | Corrected in workflow preparation. |
| Bazel rejected unnecessary `--noshow_progress` in startup-option position | Use the exact successful upstream smoke command `printf 'hello\\n' | bazel run //tests/programs/cat`; do not add a flag unless its position and CLI support are confirmed. | Corrected in reuse workflow. |
| BEP validator assumed numeric success status | See the validator correction above; always validate the actual Bazel schema and test success/failure fixtures before relying on evidence. | Regression tested and successful-run validated. |

## Working conventions and examples

### Contract-first development rules

- Before implementing a caller, write down each callee's complete input domain, every return branch, and the facts the caller must be able to reuse. A caller is checked against callee contracts, not an informal reading of the callee body (`docs/GUIDE.md:63-71, 86-106`).
- For a boolean implementation that exactly computes a mathematical predicate, prefer a bidirectional contract `(result ≡ true) ↔ Predicate ...` when callers need both directions. Pinned examples include `library/heap/src/alloc.rt:324-329` and `library/heap/src/size.rt:72-75`. Check that the implementation matches both directions; do not add an iff merely to make a caller proof pass.
- For `Option` functions, audit the success branch and every `None` branch separately. State the exact successful value and the conditions for each branch. Preserve the distinction between “success implies valid” and “valid implies success”; they are different facts.
- Treat struct ghost invariants as lifecycle obligations: establish them at every construction site and preserve them at every mutation site. Do not replace them with unproved caller preconditions. Pinned invariant guidance is in `docs/GUIDE.md:110-143`.
- First use `grind` only when the generated context contains the required facts. For a failure, record the exact goal, known hypotheses, branch, and counterexample. Use explicit `rw`/`ap`/lemma composition when a proof depends on named facts or nonlinear arithmetic; cite the exact pinned lemma and type. Do not infer that a quiet field was accepted when another error aborts the selected checker.
- To inspect an obligation, use the pinned guide's `?` proof hole and the narrowest `bazel run //PACKAGE:TARGET.dev -- --only PREFIX` selector (`docs/GUIDE.md:30-33, 145-165`). Retain the complete build log and generated needs artifacts. The current RattleLab diagnostic wrapper can print a failing goal and counterexample while omitting the complete `known` record; treat omitted context as unknown and do not fabricate hypotheses. A normal clean build remains the final acceptance gate.
- Record contract dependencies as a graph before a Grid/BFS proof run. If a caller needs a converse, exact return value, or invariant fact, expose that fact in the callee contract and validate the new generated needs fields before relying on it.

### Latest contract audit — Phase 03.2.1.11 (local, unverified)

- Run `51022018736` reported a concrete counterexample for `flat_index`: valid dimensions `1×1`, coordinate `(0,0)`, `is_valid.result=true`, but the guarded implementation's expected `Some(row * width + col)` result could still be modeled as `None`. The remaining guard is `is_in_bounds`; its contract only guaranteed `true → InBounds`. Its body computes exactly `row < height × col < width`.
- Updated `Coordinate::is_in_bounds` to the pinned, established iff form `(result ≡ true) ↔ specs.InBounds ...`. This is a local source correction based on the reported gap and exact implementation/predicate correspondence. It has **not** been compiled or theorem checked; no new proof acceptance is claimed. The existing generated needs proof term is unchanged pending the next approved `.dev` trial.
- The audit report is `docs/phase-03/phase-03.2.1.11-report.md`. It contains a full function-by-function contract matrix, dependency graph, upstream examples, and proposals for unresolved Grid semantics. No other contract was changed.
- The approved one-run follow-up was [51026088057](https://github.com/kacmazm/rattlelab/actions/runs/51026088057), source commit `2d54b8b86d44b826d73c3eac4bac9b0ff407b441`. All six cold/repeated selectors passed: `coordinate-impl-GridDimensions-is_valid`, `coordinate-impl-Coordinate-is_in_bounds`, and `coordinate-flat_index`; the formerly open `returns-then-not-is_in_bounds-clause-unnamed-5` emitted no diagnostic. Vault archive and compiler hashes matched. This establishes selected `.dev` trial success only, not a full Grid build or runtime result. Dependency fetch was 32.008s; per-selector cold/repeated timings and runner metrics are in the phase report. No proof-hole diagnostic was needed. If a future selected proof fails, the pinned guide's `?` hole should be evaluated in a separately authorized narrow run to obtain the checker need/context, and must never be reported as proof success.

### Source syntax and module paths

- Rattle source is `.rt`; mathematical specs and proof answers are `.antt`. Do not mechanically translate Rust syntax.
- Import only names actually exported by the pinned module. For example, `Prim.Native.Nat` provides natural-number arithmetic; equality used in specs came from `std.Path` (`tests/prover/facts/specs/Lib.antt:4-11`).
- Full source-module paths participate in generated proof names. A declaration in `mod coordinate` is named with the `coordinate-` prefix in AnTT (`tests/programs/allowing/jumping`).
- In proof files, follow the canonical shape from `docs/GUIDE.md` / `docs/REFERENCE.md`: no module-level `𝓁`; plain generated-needs import; each public answer binds `{𝓁}` and passes it to its needs type. Do not mix this with module-scoped binders.
- A generated `needs` record can have multiple fields per contract. The compiler's exact missing-field diagnostics are authoritative. Supply explicit proof fields or use the documented default tactic only after checking what the build actually evaluates.

### Runtime types versus mathematical models

- Runtime `bool` and logical `Bool` are distinct spellings/types in contracts. Use the logical form in AnTT binders, as upstream scalar contracts do.
- Runtime methods are not automatically available as logical record fields. If a method contract needs a mathematical fact, define or use a logical predicate over model fields.
- Vec owns a mathematical `List T` value (`Vec`'s `Owns` implementation). In contracts, `length self.now` is the established vector-length form. For a containing struct's old/new vector model, inspect generated diagnostics and upstream state examples before appending `.now`; the Grid run demonstrated that its Vec-Value projection is already a list.
- Use AnTT list functions such as `length`, `get_elem?`, `replicate`, and `set` in mathematical predicates. Keep model specs declarative and separate from runtime implementation details.
- Avoid assuming that Rust arithmetic, `Option`, indexing, casts, or negation syntax has the same meaning in an AnTT model. Check pinned imports and examples.

### Contracts and proof obligations

- `Self` is established in method contracts (`tests/prover/clause_names/src/lib.rt:11-16`). A static constructor's use of `Self` remains a Grid-specific proposal until compiled.
- Use `¬ (predicate)` for logical negation; runtime `!` caused a parser failure in Grid contracts.
- A successful runtime branch is not automatically a formal postcondition. State bounds, returned values, mutation behavior, and unchanged-state behavior over the mathematical model.
- Separate memory-safety obligations (for example, index below vector length) from semantic obligations (returned cell equals stored value; only requested cell changes; list length remains fixed).
- Never add axioms, admitted goals, unchecked assumptions, weakened specs, or proof bypasses to get a green run. If the checker rejects a goal, preserve the exact generated field, type/context if available, and diagnostic.
- `grind` is compiler-verified for the six coordinate obligations in the exact Phase 03.1 source revision. This does not establish that it solves Grid contracts or future BFS goals. `omega` is for supported arithmetic goals; do not assume it handles nonlinear products without an upstream example or actual checker evidence.

### Ownership, Drop, and collections

- Rattle has ownership/drop obligations. A value that cannot be discarded must be moved, returned, or have valid `Drop` support.
- Prefer an upstream-supported `#[derive(Drop)]` for a type owning droppable fields. `Grid` uses the derive based on pinned examples, and the prior six diagnostics disappeared in the next run; the complete Grid type remains unverified.
- Never add an empty manual destructor just to suppress ownership diagnostics. Check `Drop` bounds of every owned field and container (`library/core/src/ops.rt`, Vec Drop in alloc, and `Option<T>` Drop constraints in `library/core/src/option.rt`).
- Use only APIs in the pinned standard library. The Grid code uses indexing and explicit length guards; do not assume `Vec::at`/`at_mut` exists.

## Validation workflow discipline

1. Inspect this guide, the relevant phase report, actual diagnostics, and pinned upstream definitions/examples.
2. Make the smallest source change consistent with the evidence. Keep contracts and tests intact unless a separately approved semantic change is made.
3. Run local static checks and evidence-validator regression tests. State clearly that these do not replace Rattle theorem checking.
4. Before a remote validation, review the full diff, account/repository identity, workflow permissions, compiler vault access, pinned source/compiler hashes, secret sanitization and exact target.
5. After **every** validation run, update this guide with run URL/source commit, exact errors or accepted proof fields, actions reached, tests executed/skipped, hashes, timings/resources, and any new correction. Failed attempts are evidence and must not be erased by later success.
6. No automatic retry. A failed run requires a separate authorized attempt. Runtime tests run only after their proof/build and evidence gates pass.

### Focused Grid `.dev` trials

- The pinned upstream `bazel/rules.bzl` creates `NAME.dev` for proved `rattle_library` targets, so the staged Grid trial target is `//tests/rattlelab/grid:grid.dev`. Pinned `compiler/cli/src/arguments.rt` documents repeatable `--only PREFIX`; `compiler/proving/prover/src/select.rt` selects matching function-name prefixes and their callees, while `compiler/proving/prover/src/code.rt` defines the source-path-to-AnTT-name transform.
- The prepared pilot uses `grid-impl-Grid-is_obstacle` and `grid-impl-Grid-set_obstacle`. The prefix is derived from the staged `grid` module plus method name, not guessed from Rust spelling alone. The `.dev` output and command exit status must be retained to expose unmatched prefixes or open goals.
- `.dev` runs a theorem trial and writes no theorem/verdict. A zero exit is not full formal verification. Use it only for focused diagnostics; the existing full `bazel build //tests/rattlelab/grid:grid` plus exact-target evidence validation remains the acceptance gate. Runtime tests remain after that gate.
- The `.dev` rule keeps AnTT cache state for repeated invocations. The prepared pilot puts each selector's state under `$RUNNER_TEMP`, runs cold and repeated invocations sequentially in the same runner, excludes cache files from uploaded artifacts, and removes the state at job end. No proof cache is persisted across workflow runs. This respects the stale-cache warnings in pinned `docs/THREAT_MODEL.md`; a trial cache is never accepted as theorem evidence.

Do not edit `research/upstream`. Stage local RattleLab source into a separate runner checkout as the workflow requires. Keep compiler binaries, artifacts, credentials, Bazel outputs and research artifacts out of Git.

## Primary local records

- `docs/phase-03/phase-03.1.1-report.md` through `phase-03.1.9-report.md`: coordinate diagnostics, proof resolution, successful theorem/runtime evidence, and validator history.
- `docs/phase-03/phase-03.2.1.1-report.md` through `phase-03/phase-03.2.1.5-report.md`: Grid source, ownership, imports, contracts, reference-state correction, failed validations, and the `.dev` pilot result. The import layout error is cleared; the generated needs import remains unresolved.
- `docs/phase-03/phase-03.2.1.6-report.md`: crate-name comparison, compiler-confirmed needs namespace resolution, and unresolved generated Grid goals from run `51005340168`.
- `docs/phase-03/implementation-plan.md`: Phase 03 design and constraints.
- `docs/phase-00/bootstrap-success-report.md` and `docs/phase-00/compiler-reuse-validation.md`: compiler provenance and reuse evidence.
- `research/artifacts/`: ignored local artifacts; evidence may be sanitized and access-restricted. Do not stage these files.

## Phase 03.2.1.7: Grid proof obligations

- Run `51005340168` emitted five `is_obstacle` goals and two `set_obstacle` goals; exact goal types and available contexts are in `docs/phase-03/phase-03.2.1.7-report.md`.
- The current `flat_index` contract states only `Some index → index < CellCount`. Grid methods therefore lack the exported facts needed to connect `InBounds`, the exact successful row-major index, Grid dimension validity/storage length, and Vec owned-list/slice models. Do not answer goals by assuming a converse or exact index equation.
- Pinned Vec evidence: `library/third_party/rust/alloc/src/vec.rt:61-69,439-446` gives the owned `List T` model and identity `DerefSlice.has_elements`. Index traits at `library/core/src/ops/index.rt:7-25` have default-true ghost relations; concrete Vec/slice evidence supplies element facts.
- Pinned list evidence: `library/core/specs/Lemmas/Unsafe/Elements.antt:27-31,43-53` provides `at_bound`, `at_set_same`, and `at_set_other`; `library/alloc/specs/Lemmas/Rules.antt:13,97` confirms `get_elem?-eq-none` and `set_again` usage.
- The arithmetic helper now has a local `add-mul` + `one-mul` equality composition, but remains unverified. The default `auto` did not solve the emitted Grid goals; no tactic is credited with doing so.
- Phase 03.2.1.8 found pinned, supported type invariants: a struct `ghost` field is established by constructors, preserved by mutations, and available to users of a valid value (`docs/GUIDE.md:112-143`; `tests/programs/set/tree/src/lib.rt` and `proofs/Lib.antt`; `tests/programs/by_hand/slots/src/lib.rt` and `proofs/Lib.antt`). Grid now carries `DimensionsValid × StorageLengthMatches` as a ghost invariant; `flat_index` now states exact success-index, invalid-input `None`, valid-input success, and the original upper-bound result. These changes and their generated proof obligations remain unverified.
- No caller-side preconditions were added. `Grid::new` must establish the invariant, and `set_obstacle` must preserve it. Exact generated Grid invariant field names are intentionally not guessed; see `docs/phase-03/phase-03.2.1.8-report.md` before completing explicit needs answers.

### Phase 03.2.1.8 validation — run 51011141190

- Commit `438b25f0734a7ac9e53fc86e9acb95e662c325da` was tested once on the public Ubuntu runner using Bazel 9.3.1 and the existing pinned compiler. Vault archive and compiler SHA-256 checks passed; the compiler hash was unchanged before and after each trial.
- The pilot added selectors `coordinate-flat_index` and `grid-impl-Grid-new`, each cold and repeated. All eight selector invocations exited 1 before their selected theorem goals were evaluated. Each invocation stopped at the global `needs.coordinate-flat_index-needs` record, which lacks eight fields: four `returns-then-not-is_in_bounds-clause-unnamed-*` and four `returns-clause-unnamed-*` fields (exact suffixes are in the Phase 03.2.1.8 report).
- The diagnostic prints field names only, without expected types or hypotheses. Do not infer their exact contract correspondence from suffixes. The strengthened `flat_index` proof record is incomplete; no new flat-index guarantee is verified. Consequently neither the previous seven Grid method obligations nor the Grid constructor/preservation invariant goals were emitted. Their absence is not evidence of acceptance.
- The `expanded_row` type mismatch did not recur in output, but no proof record completed, so the arithmetic lemma remains unverified. No runtime tests ran in this `.dev` pilot.
- Timings: dependency preparation 39.693s; is-obstacle cold/repeated 91.201/0.787s; set-obstacle 1.637/0.721s; flat-index 1.494/0.712s; Grid-new 1.522/0.634s. The unusually long first selector includes first-use work; all trials still failed. Workflow job 2m47s. The run is at https://github.com/kacmazm/rattlelab/actions/runs/51011141190.
- Resource sampling: 4 vCPU, peak CPU 99.5%, peak memory 5,010,567,168 bytes, minimum available memory 11,453,702,144 bytes, 3 GiB swap with zero sampled use, minimum free disk 89,401,217,024 bytes. These measurements do not establish a resource-caused proof failure.
- The full Grid validation workflow was not changed or run. Do not call `.dev` success formal verification; this run did not succeed.

### Local `flat_index` needs-record follow-up

- After reviewing the prior accepted Coordinate proof record, the eight exact missing fields from run `51011141190` were added to `coordinate-flat_index`. Each uses the same `λ known. grind` proof-term form as the six fields accepted for the earlier contract revision.
- This reuses a previously compiler-accepted tactic shape; it does **not** establish that `grind` proves the eight new obligations. Do not infer the goals from field-name suffixes. Run `51011141190` did not expose the required expected types or `known` contexts.
- Only the `flat_index` needs record changed. Grid method proofs, Grid invariant declarations, contracts, tests, and workflows were not edited. This local attempt is unverified and has not been committed or remotely validated.

### Focused `flat_index` trial — run 51016105255

- The source commit was `9de4030925d20fa4db71b2b6274dfe1dcf90a760`. The workflow was narrowed to `coordinate-flat_index` only; cold and repeated trial calls both matched that prefix and both exited 1. Dependency preparation passed in 43.516s. Trial times were 92.642s cold and 0.778s repeated; job duration was 2m43s.
- Seven of the eight added fields were accepted by the focused `.dev` checker. `returns-then-not-is_in_bounds-clause-unnamed-5` was rejected. The exact goal printed was `option-Option-make-None {𝓁} ℕ ≡ some (known.args.coordinate.row * known.args.dimensions.width + known.args.coordinate.col)`, with width=1, row=0, col=0, height=1, and `known.is_valid.result=false`. The diagnostic says the hypotheses hold but does not print the full hypothesis list or the proof field's expected type. The artifact is in ignored `research/artifacts/grid-dev-51016105255/`.
- This is evidence for a `.dev` proof trial only, not full theorem acceptance. Do not infer the failing field's semantics from its name: use only the emitted goal. A likely issue is that the current `is_valid` postcondition gives `result=true → DimensionsValid` but not the converse needed to rule out the displayed false result for valid dimensions; confirm the generated context before changing contracts. The only workflow edit narrowed the `.dev` trial list to this selector; contracts, Grid method proofs, invariant, tests, and the full validation workflow were unchanged.
- Archive SHA-256 matched `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`; compiler SHA-256 remained `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` before/after both trials. Runner: 4 vCPU; peak CPU 99.7%; peak memory 5,118,054,400 bytes; minimum available RAM 11,641,229,312 bytes; swap 3 GiB, zero sampled use; minimum available disk 85,980,962,816 bytes.
- No runtime tests ran. The previous seven Grid method obligations and Grid invariant goals were outside the selected prefix and remain unevaluated. Do not retry automatically.

### Phase 03.2.1.10 — dimension-validity contract completeness (local only)

- The root cause of the one failed `flat_index` field is established by the contract and counterexample: `GridDimensions::is_valid` specified only `result == true → DimensionsValid`, which permits `result == false` for valid dimensions. The run showed `width=1`, `height=1`, `row=0`, `col=0`, and `is_valid.result=false`, making the `None ≡ Some(0)` goal fail.
- Strengthened `is_valid` to `(result ≡ true) ↔ specs.DimensionsValid self.width self.height`. The runtime body stays unchanged and directly mirrors `ValidDimension` (`0 < size × size ≤ 256`) for both dimensions. Pinned syntax precedent: `research/upstream/rattle/library/heap/src/alloc.rt:324-329` (`is_small`) and `library/heap/src/size.rt:72-75` (`is_natural`).
- The proof record remains the existing `coordinate-impl-GridDimensions-is_valid` `returns = λ known. grind`. The single `ensures` expression remains one generated return field; no additional field is indicated. This stronger goal is **unverified** until the pinned compiler checks it.
- `Coordinate::is_in_bounds` remains unchanged. The concrete failing diagnostic identifies `is_valid.result=false`, not a false `is_in_bounds` result on an in-bounds coordinate. Do not strengthen it without a concrete obligation.
- At preparation time, the eight flat-index fields, seven accepted `.dev` terms, Grid invariant, five semantic predicates, Grid source/proofs/tests, and workflow were untouched. The approved follow-up validation and its actual result are recorded below and in `docs/phase-03/phase-03.2.1.10-report.md`.

### Phase 03.2.1.10 controlled validation — run 51022018736

- Commit `baf2c8301aaed2d9a4b8b277f0f45141a74e3be3`; one public-runner `.dev` workflow, two selectors (`coordinate-impl-GridDimensions-is_valid`, `coordinate-flat_index`), each cold/repeated. Job failed in 2m25s. Dependency preparation passed in 31.440s. Trial durations/exits: is_valid 85.255s/1 and 0.739s/1; flat_index 1.487s/1 and 0.665s/1.
- All four trial logs reported the same one error at `coordinate-flat_index` field `returns-then-not-is_in_bounds-clause-unnamed-5`. It asks for `option-Option-make-None {𝓁} ℕ ≡ some (row * width + col)` with width=1, height=1, row=0, col=0. Unlike run `51016105255`, the new counterexample has `known.is_valid.result=true`. Exact log is preserved under ignored `research/artifacts/grid-dev-51022018736/` and in the Phase 03.2.1.10 report.
- No diagnostic pointed at `coordinate-impl-GridDimensions-is_valid`'s `returns` field, but the selector invocation still exited 1 because the flat_index error remained; do not count `is_valid` as independently accepted. The flat_index trial remains rejected. The full `known` hypotheses are not printed.
- Given `is_valid.result=true`, the concrete valid dimensions/coordinate, and the early-return implementation, the remaining guard that can return `None` is `Coordinate::is_in_bounds` returning false. Its contract currently only says `result=true → InBounds`, so false on an in-bounds coordinate is allowed. This is the next concrete contract gap indicated by the run; no `is_in_bounds` change was made in this phase. Review and separately authorize any correction.
- Compiler archive/compiler hashes matched; compiler remained `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Resource summary: 4 vCPU, peak CPU 99.65%, peak memory 5,156,864,000 bytes, minimum available memory 11,603,456,000 bytes, 3 GiB swap/zero sampled use, minimum available disk 85,978,468,352 bytes. No runtime tests or full Grid validation ran; there was no retry.
