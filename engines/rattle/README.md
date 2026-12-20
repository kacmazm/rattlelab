# Rattle coordinate foundation

This is a local Phase 03.1 source draft. It has **not** yet been compiled by Rattle or checked by AnTT. The proof file contains a real AnTT proof attempt using upstream's `grind_qf` tactic; only a successful checked Bazel build on Linux can establish whether it is accepted.

## Contents

- `src/coordinate.rt`: typed row/column and grid dimensions, runtime bounds checks, and a fallible row-major flat index.
- `src/tests.rt`: Rattle test cases for 1×1 and 256×256 limits, valid/boundary coordinates, invalid sizes and flat-index values.
- `specs/Lib.antt`: mathematical dimension, bounds and cell-count definitions.
- `proofs/Lib.antt`: proof attempts for the bounds contracts and flat-index cell-count property.
- `BUILD.bazel`: pinned-upstream `rattle_library` and `rattle_test` rules.

The coordinate and dimension fields use `u16`, which represents the complete accepted dimension range and values that must be rejected. The computed flat index is `u32`; on a valid 256×256 grid its maximum is 65,535 and cell count is 65,536. This avoids architecture-dependent intermediate `usize` arithmetic in this first module. Future use as a `Vec` index will require a checked conversion to the target `usize` and a proof of that conversion.

`flat_index` returns `None` for invalid grid dimensions or an out-of-bounds coordinate. A returned index carries the intended contract `index < CellCount(width,height)`. Contracts are proof obligations, not runtime checks; the function performs explicit checks before calculating the index.

## Remote build procedure

The local Mac must not execute the preserved Linux ELF compiler. Once the RattleLab repository/workflow source is hosted and the separate workflow execution is approved, the prepared workflow stages this directory into a temporary copy of the pinned upstream checkout and invokes the verified compiler there. The pristine local `research/upstream/` checkout is not edited.

Equivalent manual runner commands after artifact verification and compiler installation:

```bash
cd "$RUNNER_TEMP/rattlelab-coordinate/upstream/rattle"
bazel test \
  --build_event_json_file="$RUNNER_TEMP/rattlelab-coordinate/artifacts/bazel-events.json" \
  --build_event_publish_all_actions \
  //tests/rattlelab/coordinate:coordinate_test
```

The test target is intended to compile/check the coordinate crate and execute its Rattle tests. The workflow also checks Build Event Protocol evidence for successful command, target, test, theorem and verdict actions, and checks compiler SHA-256 before/after. These are planned checks, not results yet.

## Compiler retention

The original Actions artifact ID `17368101314` expires at `2026-12-27T13:20:02Z`. The local archive is preserved at `research/artifacts/rattle-bootstrap-50604173564.zip` and its expected hash is `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`. After GitHub expiration, the current workflow will need an explicitly approved private/durable artifact delivery mechanism. None has been selected or used; do not publish the compiler binary as part of this project.
