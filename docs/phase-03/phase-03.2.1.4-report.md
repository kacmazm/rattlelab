# Phase 03.2.1.4 — Reference State Projection Corrections

## Change review

This phase applies the approved reference-state corrections to the five diagnostics from run `50899351893`.

- `Grid::is_obstacle(&self)`: the bounds, row-major index, and occupancy model now use `self.now` for the current immutable-reference value. The Vec's mathematical occupancy value remains the direct list model (`self.now.occupied`), without an extra `.now`.
- `Grid::set_obstacle(&mut self)`: invalid-coordinate and successful-update index expressions use pre-state dimensions through `self.old`. The dimension-preservation clause remains `self.new.dimensions ≡ self.old.dimensions`. Occupancy length, `CellUpdated`, and `StorageUnchanged` use the appropriate old/new occupancy list models.
- Constructor contracts remain over the returned `Self` value and its direct occupancy list. No constructor or coordinate implementation changed.

These expressions follow the compiler's reported state record shapes and pinned upstream usage: `library/core/tests/keyed_once/src/lib.rt:67-77` uses `self.now.bytes`; `library/std/src/collections/focus.rt:90-102` uses immutable `self.now` and mutable `self.old`/`self.new`; `library/std/src/collections/hash_map/slots.rt:125-141` specifies pre-state and post-state through `self.old` and `self.new`.

## Preserved guarantees

- `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, and `StorageUnchanged` remain present and referenced.
- Explicit bounds checks, indexing implementation, runtime behavior, and Grid runtime tests are unchanged.
- The accepted coordinate implementation and coordinate proof source are unchanged.
- No proof term, verification setting, axiom, admitted goal, bypass, or weakened contract was introduced.

## Local validation

- `git diff --check`: passed.
- `bash scripts/test-grid-evidence.sh`: passed all Grid evidence-validator positive and negative regression cases.
- Static contract audit: immutable contract references use `self.now`; mutable pre-state uses `self.old`; post-state uses `self.new`; occupancy fields use list models without an extra `.now`.
- These local checks do not establish Rattle compilation or theorem acceptance.

## Controlled validation result

The approved source was committed and pushed as `483d6172c3190bd7294653402069c4792ac6eeda`. Exactly one manual validation ran: [run 50995717931](https://github.com/kacmazm/rattlelab/actions/runs/50995717931), which completed with failure after 13m0s. The five RefValue/MutValue projection diagnostics from run `50899351893` were not reported again. The build instead stopped while parsing the Grid proof module.

Exact diagnostic, reported for both `//tests/rattlelab/grid:grid.tests` and `//tests/rattlelab/grid:grid`:

```text
error: a `from` line stands at the top of its file, above every declaration, fixity line and block, so that a name means the same all the way down; move this line there
  --> tests/rattlelab/grid/proofs/Lib.antt:27:1
27 | from Prim.Native.Nat use ℕ, ◌*◌, ◌+◌, ◌<◌, ◌≤◌
```

The import at line 27 follows earlier declarations in `proofs/Lib.antt`. AnTT requires each `from` import to precede declarations, fixity lines and blocks. This is a proof-module ordering error; it is not evidence that an arithmetic goal was accepted or rejected. The checker did not reach the Grid semantic proof obligations. The source was not changed after this run and no retry was started.

| Evidence | Result |
|---|---|
| Vault archive SHA-256 | Expected and observed `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` |
| Compiler SHA-256 before and after | Expected and observed `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` |
| Pinned upstream / Bazel | `3237c1496bb7566637d2bacf51c67d8c984d4e56` / `9.3.1` |
| Validator regressions, vault retrieval, source staging, dependency preparation | Passed |
| Grid target | Failed; Bazel exit status 1, theorem build elapsed 719.713s |
| Runtime tests | Skipped because the theorem/evidence gate failed |
| Generated Grid obligations and semantic predicates | Not evaluated; none may be labeled verified |

Runner sampling: 154 samples at 5-second intervals, 4 vCPUs, peak CPU 100% (4 vCPU equivalents), peak memory 10,269,937,664 bytes, minimum available memory 6,490,382,336 bytes, 3 GiB swap with 86,016 bytes peak use, and minimum available disk 80,635,375,616 bytes. Resource pressure is not established as the failure cause.

The complete sanitized artifact is retained locally under ignored `research/artifacts/grid-validation-50995717931/`. The corrections in this phase therefore removed the previously observed reference-state diagnostics, but the Grid contracts and proof obligations remain not fully compiler-verified due to the proof import ordering error. A separate approval is required before changing source or launching another validation.
