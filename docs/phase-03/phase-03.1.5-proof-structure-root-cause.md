# Phase 03.1.5 — Coordinate Proof Module Structure Root Cause

## Finding

The three attempts used the universe level `𝓁` at the wrong scope. The proofs module was declared with a module-level `{𝓁}` binder, while each generated function obligation is meant to be named by a proof declaration that binds its own `{𝓁}` and passes it to the `needs` type. In the first attempt, local proof binders were nested under the module binder and AnTT reported duplicate binders. In the second attempt, those local binders were removed, leaving only the module-scoped level; all three generated names were then unnameable. The third attempt instantiated the needs module with the module-scoped level, but left the proof declarations module-scoped too, and the same names remained unnameable.

The evidence-backed correction is to follow the normal proof-file shape: no universe binder on `mod proofs`, no universe argument on the `needs` import, and an explicit universe binder on each public proof declaration. This structure is present in the official guide and reference, in multiple pinned upstream impl-method examples, and in a public third-party Rattle project. The edit below is a local source correction, not yet compiler-validated.

## Exact structure change

`engines/rattle/proofs/Lib.antt` now follows this form:

```text
from RattleGenerated.Prelude use ThisTarget
mod proofs ⦃this_target : ThisTarget⦄ where

use Rattle.coordinate.crate.needs as needs
pub from Rattle.core.specs.Lemmas.Auto use auto as default_tactic

pub impl-Coordinate-is_in_bounds {𝓁} : needs.impl-Coordinate-is_in_bounds-needs {𝓁}
impl-Coordinate-is_in_bounds = record { returns = λ known. grind }

pub impl-GridDimensions-is_valid {𝓁} : needs.impl-GridDimensions-is_valid-needs {𝓁}
impl-GridDimensions-is_valid = record { returns = λ known. grind }

pub flat_index {𝓁} : needs.flat_index-needs {𝓁}
flat_index = record { returns = λ known. grind }
```

The only change is binder and import placement. Runtime code, specs, contracts, tests, default tactic, explicit proof terms, and Bazel targets remain unchanged.

## Evidence

### Official pinned upstream

- `research/upstream/rattle/docs/GUIDE.md` and `docs/REFERENCE.md` show the canonical proof file: `mod proofs ⦃this_target : ThisTarget⦄`, plain `use Rattle.a.crate.needs as needs`, then `pub max {𝓁} : needs.max-needs {𝓁}`. The text says proof answers bind the level and pass it on.
- `research/upstream/rattle/tests/arrays/lengths/proofs/Lib.antt` uses the same no-module-level-binder and plain-import form for several impl methods, including `impl-Stack-N-T-push {𝓁} : needs.impl-Stack-N-T-push-needs {𝓁} ...`.
- `research/upstream/rattle/tests/programs/separate/a/proofs/Lib.antt` uses the same declaration pattern for free functions and impl methods (`max`, `impl-Tally-new`, `impl-Tally-count`).
- `research/upstream/rattle/compiler/proving/proof-terms/src/builder/declarations.rt` constructs each generated needs type by appending `-needs` to the planned function name. `compiler/proving/prover/src/generated/answers.rt` separately constructs goal names as `<function>-<goal>` and defines them in the needs module. Neither source supports changing the spelling to match the diagnostics; the requested RattleLab names are consistent with the generated-name mechanism and upstream examples.

### Public third-party implementation

The public [bruce3401/llm.rattle](https://github.com/bruce3401/llm.rattle) README claims `bazel build //:llm` succeeds only when all described proofs pass, and documents a full Rattle build. Its public `dot/proofs/Lib.antt` uses `mod proofs ⦃this_target : ThisTarget⦄`, imports its `needs` module without a level argument, and binds `{𝓁}` on each generated proof declaration. It includes an impl-related generated needs reference (`dot-overflow_add-total-goal`) as well as ordinary function obligations.

The repository currently exposes no GitHub Actions workflow or public Actions run history (`actions/runs` reported zero runs). Its successful proof build is therefore a project README claim and source-pattern corroboration, not an independently inspected CI result. This report does not present it as reproduced evidence.

The [RattleSolana/Rattle-Solana-Client](https://github.com/RattleSolana/Rattle-Solana-Client) README documents a full `bazel build //client:rattlesol` intended to fail unless modules are proved memory safe, but its roadmap still marks that full-client stage as next. It is not evidence that its complete client proof build has already succeeded. It does publish AnTT specs/proofs for an AMM, but I found no public workflow run that independently establishes them.

### Issues

No upstream issue found in the inspected results reports this specific needs-module universe-binding error. [Issue #31](https://github.com/anthropics/rattle/issues/31) is relevant to process rather than the syntax: it argues that proof work must retain exact open goals and checker output instead of relying on summaries. We have preserved the exact third-run errors in the sanitized local artifact. [Issue #24](https://github.com/anthropics/rattle/issues/24) discusses specification review and reinforces that successful checking proves conformance to the written spec, not that the spec captures intent; it does not diagnose this failure.

## Relationship to the three failures

| Attempt | Scope shape | Diagnostic |
|---|---|---|
| First (`50643666162`) | `𝓁` bound on `mod proofs` and again on individual declarations | Three “already in scope” binder errors |
| Second (`50673072742`) | `𝓁` bound only on `mod proofs`; plain `needs` import; proof declaration signatures inherit the module level | Three generated needs names unnameable |
| Third (`50793823305`) | `𝓁` bound only on `mod proofs`; needs import explicitly instantiated with `{𝓁}`; proof declarations still do not bind `𝓁` | Same three names unnameable |
| Prepared correction | No module-level `𝓁`; plain needs import; each `pub` proof declaration binds and passes `{𝓁}` | Matches official canonical and upstream impl-method patterns; not yet run |

This structure is the confirmed source-pattern correction. The missing per-declaration level binder is the most likely root of the remaining name-resolution failure. Because the compiler has not run against this new file, final confirmation still requires a future Linux theorem check.

## Are explicit proof declarations required?

Not necessarily for every generated obligation. Official documentation says `default_tactic` tries goals that have no handwritten answer. A proof can therefore omit an explicit declaration when the configured tactic discharges that obligation. Here, the three explicit declarations select `grind` for their record-return goals, while `auto` is configured as the default for unanswered goals. No run has reached either route. Keep the declarations for the next diagnosis so name resolution is tested directly and the configured terms remain unchanged; later evidence can determine whether `auto` alone suffices.

## Validation boundary and next step

The source now matches the established declaration shape, but it has not been compiled locally or remotely. The host cannot run the Linux compiler. No new workflow was dispatched in this investigation. The next experiment must separately be authorized, use the preserved compiler and pinned upstream commit, and capture exact theorem diagnostics. If names resolve, only then can AnTT evaluate the `grind` proof terms and expose arithmetic obligations. Runtime tests should remain gated on successful proof-bearing build.

No axioms, admitted proofs, weakened contracts, proof bypasses, runtime edits, compiler changes, or BFS code were introduced.
