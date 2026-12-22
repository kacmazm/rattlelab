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

Run [50899351893](https://github.com/kacmazm/rattlelab/actions/runs/50899351893) failed in Grid contract checking before the corrections in this phase. It checked commit `2715012ab035048c393fa85260f5c8588d97aaee` and reported five `RefValue`/`MutValue` errors caused by direct `self.dimensions` projections. Compiler archive and executable hashes matched; runtime tests were skipped. Exact diagnostics and resources are preserved in [Phase 03.2.1.3](phase-03.2.1.3-report.md) and the ignored local artifact directory.

The source changes in this report are prepared for the one approved revalidation. Until that run completes, the corrected Grid contracts, all five semantic predicates, generated Grid proof obligations, and Grid runtime tests are **not compiler-verified**.

## Next validation

The approved workflow is the manual `rattlelab-grid-validation.yml` workflow. It reuses the private compiler vault and pinned upstream checkout, validates both hashes, checks the Grid theorem target, and runs runtime tests only after the theorem/evidence gate passes. No compiler bootstrap or automatic retry is allowed. This report must be updated with that run's exact outcome.
