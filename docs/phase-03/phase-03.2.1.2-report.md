# Phase 03.2.1.2 — AnTT Imports and Ownership Corrections

## Status

Prepared locally against the pristine upstream checkout at `3237c1496bb7566637d2bacf51c67d8c984d4e56`. No Rattle compilation, AnTT theorem check, or runtime test was performed. No workflow was dispatched; no commit or push was made. The five Grid semantic predicates and the existing coordinate implementation are preserved.

## Corrections prepared

1. In `engines/rattle/specs/Lib.antt`, removed the unsupported equality import from `Prim.Native.Nat` and imported `◌≡◌` from `std.Path`.
2. In `engines/rattle/proofs/Lib.antt`, explicitly imported `◌≡◌` from `std.Path`, since the Grid arithmetic lemma uses equality in its local type annotations.
3. Added `#[derive(Drop)]` to `Grid`. This asks Rattle's generated Drop implementation to dispose of the fields according to their actual Drop semantics. No empty/manual Drop implementation was added, and no test was removed or relaxed.

The Grid test source remains unchanged. Deriving Drop for Grid addresses all six diagnostic locations at the common type level: the `Some(grid)` match, local Grid bindings at function exits, and the two temporary `Option<Grid>` results used by invalid-dimension assertions.

## Upstream evidence

### Equality operator

- The pinned source contains a working natural-number/list specification at `tests/prover/facts/specs/Lib.antt:4-11`. It imports `ℕ` from `Prim.Native.Nat` and `◌≡◌` separately from `std.Path` before using equality over a list lookup. This matches the diagnosed operator provenance and the correction.
- `library/std/specs/System.antt:20` publicly declares the `Path` module. The same exact `from std.Path use ◌≡◌` form occurs in `library/arena/specs/Lib.antt:39` and `library/core/specs/Sequences/Slice/Keeping.antt:21`.
- `Prim.Native.Nat` remains the source of the Grid's natural-number and arithmetic operators; it is no longer asked to export equality.

### Drop and ownership

- `library/core/src/ops.rt:49-67` defines `Drop` and explains that the compiler calls `drop` and then drops each field. `library/core/src/ops.rt:74-85` provides Drop for `Copy` types, so the `GridDimensions` field is disposable through its existing `Copy` implementation.
- The standard allocator's `Global` is `#[derive(Clone, Copy)]` at `library/third_party/rust/alloc/src/alloc.rt:18-22`.
- `Vec<T, A>` is declared at `library/third_party/rust/alloc/src/vec.rt:43-48`; its Drop implementation is at lines 463 onward and is parameterized by `T: Drop` and `A: Allocator + Drop`. `bool` is Copy, hence Drop via the core implementation above; the default `Global` allocator is also Copy/Drop. This supports `Vec<bool>` as a field eligible for derived destruction.
- `library/std/src/net/dns/message.rt:32-45` applies `#[derive(Drop)]` to a named type owning a `Vec<u8>`. `library/std/src/thread/ending.rt:53-58` derives Drop for a struct with `Vec<Joiner<()>>` and scalar state. `tests/arrays/owned/src/main.rt:6-14` derives Drop for owners of arrays and nested `Option<Box<_>>` values.
- The `Option<T>` APIs that dispose of contained values are explicitly bounded by `T: Drop`, for example `library/core/src/option.rt:106-118`. Once `Grid: Drop`, the temporary `Option<Grid>` test expressions have a legitimate disposal route instead of leaking a non-Drop value.
- `library/alloc/proofs/Vec/Truncating.antt:396-410` contains the pinned standard library's proof implementation for the Vec Drop action. This is upstream evidence of real vector disposal semantics, not a proposed no-op destructor.

The compiler must still verify that the derived Grid Drop action's generated obligations are met. The upstream evidence justifies the derive and field bounds; it does not constitute a RattleLab proof result.

## Comprehensive audit

| Area | Source-level finding | Validation status |
| --- | --- | --- |
| Grid spec imports | `ℕ`, multiplication and ordering remain from `Prim.Native.Nat`; equality is now from the upstream-used `std.Path` module. List and Option names have matching upstream module uses. | Import locations confirmed in pinned source; not compiled locally |
| Grid proof imports | The arithmetic helper names `add-mul`, `mul-le-mul_right`, and `mul_comm` are used in pinned upstream proofs. Equality is now imported from `std.Path`. | Names confirmed; lemma and proof obligations remain unchecked |
| Standard Vec API | `Vec::at`/`at_mut` remain absent; indexing uses `Index`/`IndexMut` with explicit bounds guards, matching `library/alloc/src/vec/bounds.rt`. | Confirmed from pinned source; prior run emitted no old API diagnostics |
| Function signatures | `set_obstacle` returns `bool`, matching its `true`/`false` branches. `is_obstacle` returns `Option<bool>`. | Source inspected; no current compiler evidence |
| Grid ownership | `Grid` owns dimensions and `Vec<bool>`; derived Drop is appropriate for disposing both fields. | Field Drop support traced upstream; derive not mechanically checked |
| Invalid-dimension tests | `Grid::new(...).is_none()` creates `Option<Grid>` temporaries. The reported issue is the contained non-Drop `Grid`; derived Grid Drop gives Option's conditional disposal a valid bound. | Root cause supported by diagnostics and upstream Option/Drop conventions |
| Predicates and proof names | `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, `StorageUnchanged`, and the existing generated proof declarations were not removed or weakened. | Textual diff confirms preservation; proof status remains unverified |
| Models / arithmetic | List length, `replicate`, `get_elem?`, `set`, and row-major arithmetic models are unchanged. No checker context established compatibility of their generated obligations. | No additional source incompatibility confirmed; still requires checker |
| Generated `needs` naming | Existing proof declarations remain. Grid obligations were not reached in run 50890791748. | Unresolved until Rattle/AnTT build evidence |

## Local checks

- `git diff --check`: passed.
- `scripts/test-grid-evidence.sh`: all positive and negative evidence-validator regression cases passed.
- Static audit confirmed there are no remaining `.at(` / `.at_mut(` calls and no equality import from `Prim.Native.Nat` in `engines/rattle`.
- Full upstream/API review was performed against the pinned source and exact commit recorded above.
- Compiler, AnTT and runtime checks: not run, as required for this preparation phase.

## Remaining uncertainties

- Whether the Rattle compiler accepts the new `std.Path` imports in this crate's generated spec/proof modules.
- Whether `#[derive(Drop)]` for Grid elaborates with the generated crate's actual field witnesses and produces additional theorem obligations.
- Whether all five semantic predicates and the Grid indexing contracts can be discharged once name resolution and ownership checks pass.
- Whether any further generated `needs` fields appear after these earlier failures are removed.

The next step is review of this local diff. It does not authorize a commit, push, or remote validation.
