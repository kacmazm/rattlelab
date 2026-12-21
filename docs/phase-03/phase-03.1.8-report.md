# Phase 03.1.8 — Coordinate Proof Completion (Pre-validation)

## Status

Prepared, not compiler-validated. No GitHub Actions workflow was started. None of the proof fields below is marked verified.

The proof module retains the working `coordinate-` declaration names and the existing generated-needs import. The `flat_index` proof record now explicitly supplies the six fields reported missing by run [50803902644](https://github.com/kacmazm/rattle/actions/runs/50803902644), alongside its existing `returns` proof.

## Evidence from run 50803902644

The saved `bazel-build.stderr` reports the same missing record fields for both `//tests/rattlelab/coordinate:coordinate` and `:coordinate.tests`:

```text
missing field(s) of `needs.coordinate-flat_index-needs`:
returns-then-not-is_in_bounds, cast-row, cast-col, cast-width,
overflow_mul-result, overflow_add-result
```

The prior name-resolution errors are absent. This diagnostic does not print the dependent types of those six fields, their local `known` record projections, or their proof goals. The retained artifact therefore does not establish those exact types. I have not inferred or fabricated the missing generated interface. The exact field types and contexts must be confirmed from the compiler-generated needs interface or a subsequent compiler diagnostic/evidence artifact before they can be reported as exact.

## Field-by-field analysis

| Field | Exact generated type in retained evidence | Intended obligation and available facts | Prepared term and upstream precedent |
| --- | --- | --- | --- |
| `returns-then-not-is_in_bounds` | Not printed by run 50803902644 | Show the early-return branch is consistent with the `None` result when the bounds predicate is false. The implementation returns `None` when `!dimensions.is_valid() || !coordinate.is_in_bounds(dimensions)`. | `λ known. grind`. Conditional-return obligations are explicit in upstream `examples/zlib/zip/proofs/Lib.antt` (`decompress-returns-then-not-is_header` and `...then-not-eq`), although those examples use richer stream facts. |
| `cast-row` | Not printed | Preserve the value of `coordinate.row : u16` when widened to `u32`; every `u16` value is representable in `u32`. | `λ known. grind`. Widening semantics are defined in pinned `compiler/proving/proof-terms/src/operators/widening.rt`; exact local field context remains unavailable. |
| `cast-col` | Not printed | Same lossless `u16` to `u32` widening obligation for `coordinate.col`. | `λ known. grind`; same widening implementation evidence. |
| `cast-width` | Not printed | Same lossless widening obligation for `dimensions.width`. A valid dimension is additionally between 1 and 256. | `λ known. grind`; same widening implementation evidence. |
| `overflow_mul-result` | Not printed | Establish that `row * width` is representable in the target arithmetic. On the successful branch, `row < height ≤ 256` and `width ≤ 256`, so `row ≤ 255` and `row * width ≤ 65,280`. | `λ known. grind`. Upstream arithmetic proof patterns include `examples/zlib/format/proofs/Huffman.antt` (`...overflow_mul-code`) and `examples/zlib/blocks/proofs/Wide.antt` (`wide-append-overflow_mul-result`). |
| `overflow_add-result` | Not printed | Establish that `row * width + col` is representable. Since `col < width ≤ 256`, `col ≤ 255`; the sum is at most 65,535. | `λ known. grind`. Upstream patterns include Huffman `...overflow_add-code` and Wide `wide-append-overflow_add-result`. |

The generated `known` context is field-specific. Until the generated needs interface is available, the table’s contextual inequalities are derived from the source guards and existing contracts, not asserted to be names of projections available to each proof.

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

Only `engines/rattle/proofs/Lib.antt` is changed in this preparation: the six missing fields are now explicit record entries, each using the upstream-documented `grind` tactic. Source contracts, runtime implementation, tests, compiler settings, workflow files, and the Rust engine are unchanged.

The local machine cannot run the pinned Linux x86-64 compiler. No compiler build, proof check, or workflow execution was performed. Static review can confirm the record includes all six names and the diff has no whitespace errors, but only a remote proof-bearing build can confirm syntax, exact goal compatibility, or proof acceptance. Approval is required before that workflow is started.

## Next evidence needed

The approved validation should preserve the generated needs interface (or a sanitized representation of it) in addition to theorem logs. It should then report each field’s actual type/context and checker result. If `grind` fails, preserve the goal and diagnostic; do not weaken contracts or bypass proof checking.
