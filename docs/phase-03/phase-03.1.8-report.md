# Phase 03.1.8 — Coordinate Proof Completion

## Status

The six supplied proof fields were accepted by the checker as part of the successful coordinate theorem action in run `50808617775`. The overall GitHub job is marked failed because a separate workflow evidence validator misread Bazel's structured exit-code representation. Runtime tests were skipped by that validator gate.

The proof module retains the working `coordinate-` declaration names and the existing generated-needs import. The `flat_index` proof record now explicitly supplies the six fields reported missing by run [50803902644](https://github.com/kacmazm/rattle/actions/runs/50803902644), alongside its existing `returns` proof.

## Evidence from run 50803902644

The saved `bazel-build.stderr` reports the same missing record fields for both `//tests/rattlelab/coordinate:coordinate` and `:coordinate.tests`:

```text
missing field(s) of `needs.coordinate-flat_index-needs`:
returns-then-not-is_in_bounds, cast-row, cast-col, cast-width,
overflow_mul-result, overflow_add-result
```

The prior name-resolution errors are absent. That diagnostic did not print the dependent types of those six fields, their local `known` record projections, or their proof goals. The successful theorem action in run `50808617775` accepted all six supplied terms, but did not emit field-by-field goal types or contexts. Exact generated field types and `known` projections remain unavailable in retained evidence; no failed-field goal exists for this run.

## Field-by-field analysis

| Field | Exact generated type in retained evidence | Intended obligation and available facts | Prepared term and upstream precedent |
| --- | --- | --- | --- |
| `returns-then-not-is_in_bounds` | Not printed by run 50803902644 | Show the early-return branch is consistent with the `None` result when the bounds predicate is false. The implementation returns `None` when `!dimensions.is_valid() || !coordinate.is_in_bounds(dimensions)`. | `λ known. grind`. Conditional-return obligations are explicit in upstream `examples/zlib/zip/proofs/Lib.antt` (`decompress-returns-then-not-is_header` and `...then-not-eq`), although those examples use richer stream facts. |
| `cast-row` | Not printed | Preserve the value of `coordinate.row : u16` when widened to `u32`; every `u16` value is representable in `u32`. | `λ known. grind`. Widening semantics are defined in pinned `compiler/proving/proof-terms/src/operators/widening.rt`; exact local field context remains unavailable. |
| `cast-col` | Not printed | Same lossless `u16` to `u32` widening obligation for `coordinate.col`. | `λ known. grind`; same widening implementation evidence. |
| `cast-width` | Not printed | Same lossless widening obligation for `dimensions.width`. A valid dimension is additionally between 1 and 256. | `λ known. grind`; same widening implementation evidence. |
| `overflow_mul-result` | Not printed | Establish that `row * width` is representable in the target arithmetic. On the successful branch, `row < height ≤ 256` and `width ≤ 256`, so `row ≤ 255` and `row * width ≤ 65,280`. | `λ known. grind`. Upstream arithmetic proof patterns include `examples/zlib/format/proofs/Huffman.antt` (`...overflow_mul-code`) and `examples/zlib/blocks/proofs/Wide.antt` (`wide-append-overflow_mul-result`). |
| `overflow_add-result` | Not printed | Establish that `row * width + col` is representable. Since `col < width ≤ 256`, `col ≤ 255`; the sum is at most 65,535. | `λ known. grind`. Upstream patterns include Huffman `...overflow_add-code` and Wide `wide-append-overflow_add-result`. |

The generated `known` context is field-specific. The table’s contextual inequalities are derived from source guards and existing contracts, not asserted to be names of projections available to each proof. The successful theorem action confirms the terms type-check and discharge their obligations together, without exposing generated context names.

## Mathematical bounds

On the successful path, `GridDimensions::is_valid` and its contract provide `1 ≤ width,height ≤ 256`; `Coordinate::is_in_bounds` provides `row < height` and `col < width`. Thus:

```text
row ≤ 255
width ≤ 256
row × width ≤ 255 × 256 = 65,280
col ≤ 255
row × width + col ≤ 65,535
width × height ≤ 65,536
```

Therefore a successful flat index is representable as `u32` and is strictly below the cell count, provided the checker’s generated branch and cast obligations expose the expected facts. The inequalities explain the intended proof; they are not themselves checker evidence.

For invalid dimensions or an out-of-bounds coordinate, the implementation returns `None` before casts and arithmetic. The property that `None` is returned on those inputs is a control-flow obligation, distinct from the successful-result postcondition.

## Pinned upstream references inspected

- `compiler/proving/proof-terms/src/operators/widening.rt`: widening-cast modeling and exactness machinery.
- `examples/zlib/zip/proofs/Lib.antt`: explicit conditional-return needs fields.
- `examples/zlib/format/proofs/Huffman.antt`: arithmetic overflow obligations discharged with `grind` and supporting lemmas.
- `examples/zlib/blocks/proofs/Wide.antt`: multiplication/addition overflow proof fields.
- `library/heap/proofs/Size.antt` and `library/heap/proofs/Page/Word.antt`: `omega` proofs for multiplication/addition overflow where linear bounds are available.
- `library/core/proofs/Values/Text/Counting.antt`: cast-related `omega only` pattern.

These examples justify the proof-field and tactic shapes. They do not prove that the current coordinate goals are discharged by `grind`.

## Changes and validation boundary

Only `engines/rattle/proofs/Lib.antt` changed in the proof implementation: the six missing fields are explicit record entries, each using the upstream-documented `grind` tactic. Source contracts, runtime implementation, tests, compiler settings, workflow files, and the Rust engine are unchanged.

Before remote validation, static review confirmed the record includes all six names and `git diff --check` passed. The local Mac did not run the pinned Linux x86-64 compiler. Remote proof acceptance is recorded below.

## Next evidence needed

The run preserved theorem actions and Bazel BEP, but not the generated needs interface. This limits field-level type/context reporting. `grind` discharged the obligations as a group; no explicit auxiliary arithmetic lemma was needed for this version of the coordinate crate. Runtime execution remains a separate outstanding validation.

## Controlled validation result — run 50808617775

- Run: [50808617775](https://github.com/kacmazm/rattlelab/actions/runs/50808617775), source commit `361f562`.
- Repository: public `kacmazm/rattlelab`; standard Ubuntu 24.04 x86-64 runner.
- Compiler artifact: original artifact `17368101314`, archive SHA-256 `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`.
- Compiler SHA-256 before/after: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` (unchanged).
- Pinned upstream: `3237c1496bb7566637d2bacf51c67d8c984d4e56`; Bazel `9.3.1`.
- Dependency fetch: 41.755 s. Bazel build: exit 0 in 576.046 s. Full job: 10m51s.
- BEP summary: 16 theorem actions, 16 successful; the `coordinate` and `coordinate.tests` theorem actions both succeeded. No verdict action was emitted.
- Runner sample: 4 vCPU; peak memory 10.18 GB; minimum available memory 6.58 GB; 3 GiB swap with 45,056 bytes peak use; minimum disk available 80.60 GB; CPU reached 100% utilization.

### Proof field results

| Field | Result | Evidence |
| --- | --- | --- |
| `returns-then-not-is_in_bounds` | Accepted | Included in the `coordinate` record; the coordinate `RattleTheorem` action succeeded. |
| `cast-row` | Accepted | Same successful coordinate theorem action. |
| `cast-col` | Accepted | Same successful coordinate theorem action. |
| `cast-width` | Accepted | Same successful coordinate theorem action. |
| `overflow_mul-result` | Accepted | Same successful coordinate theorem action. |
| `overflow_add-result` | Accepted | Same successful coordinate theorem action. |

The checker did not report per-field expected types or `known` projections because these fields were accepted. All six proof terms use `grind`; the successful theorem action establishes that `grind` was sufficient for these obligations with the current contracts and generated context. No explicit helper lemma was needed. This verifies only the checked `flat_index` contract and its generated obligations, not broader pathfinding properties.

### Why GitHub marks the job failed

The workflow's `validate-coordinate-build-evidence.sh` expected BEP `.finished.exitCode.code` to equal numeric `0`. Bazel 9.3.1 emitted `.finished.exitCode.name` as `SUCCESS` and omitted `.finished.exitCode.code`. Raw BEP records `overallSuccess: true`; both coordinate theorem actions have `action.success: true`; Bazel stdout says `Build completed successfully`. The workflow therefore failed after the proof build, inside the evidence-validation script. This is a validator failure, not a Rattle proof rejection.

Runtime tests were **not evaluated**. The workflow gates the test step on the entire proof step, including the failed evidence validator. No runtime result is claimed. Do not dispatch a retry without separate approval.

The sanitized run artifact is preserved under ignored `research/artifacts/coordinate-validation-50808617775/` and remains outside Git.
