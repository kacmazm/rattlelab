# Phase 03.2.1.1 — Grid Compilation Corrections and Revalidation

## Outcome

The approved Grid correction was committed as `9a1db82951e9216590d006187979e65c9b37b6ff` and validated once on GitHub Actions run [50890791748](https://github.com/kacmazm/rattlelab/actions/runs/50890791748). The private compiler vault retrieval and both pinned hashes passed. The Grid build failed after 497.434 seconds. Runtime tests were skipped. No Grid safety or semantic property is verified by this run.

No compiler bootstrap, retry, source correction after the run, or BFS work occurred.

## Applied source corrections

- `Grid::is_obstacle` uses the standard `Vec` indexing form `self.occupied[index]`.
- `Grid::set_obstacle` declares `-> bool` and writes using `self.occupied[index] = blocked`.
- Both operations retain explicit length guards immediately before indexing.
- Runtime test cases include rectangular maps, valid set/clear and unchanged neighbors, invalid reads/writes and unchanged storage, plus the 256×256 corner cell.

These changes removed the previous run's `Vec::at`/`at_mut` and missing return-type diagnostics from the captured output. Their absence is not proof that the target builds successfully.

## Run and provenance

| Item | Observed evidence |
| --- | --- |
| Run / job | [50890791748](https://github.com/kacmazm/rattlelab/actions/runs/50890791748/job/157086235094), job `157086235094` |
| Source commit | `9a1db82951e9216590d006187979e65c9b37b6ff` |
| Runner | Ubuntu 24.04.5, x86-64, Intel Xeon 6973P-C, 4 vCPU, AVX2 |
| RAM / swap | 15.6 GiB RAM; 3 GiB swap; sampled peak swap use 81,920 bytes |
| Disk | 144.3 GiB total; sampled peak use 69.1 GiB; minimum available 75.1 GiB |
| Compiler vault | Private release `bootstrap-3237c14`, asset `rattle-bootstrap-50604173564.zip`; retrieval step passed |
| Archive SHA-256 | `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc` (matched expected) |
| Compiler SHA-256 | `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0` before and after build (matched expected) |
| Upstream | `3237c1496bb7566637d2bacf51c67d8c984d4e56` |
| Bazel | 9.3.1, expected and observed |
| Dependency preparation | 39.443 seconds, exit 0 |
| Grid theorem/build target | `//tests/rattlelab/grid:grid`; 497.434 seconds; exit 1 |
| Whole job | 9m23s; conclusion `failure` |
| Runtime target | Skipped because proof-bearing build/evidence validation failed |

The 110 resource samples (5-second interval) recorded peak memory use of 10,229,096,448 bytes, minimum available memory of 6,530,183,168 bytes, and 100% runner CPU busy (4 vCPU equivalent). These samples do not establish that resource pressure caused the failure. Bazel BEP reported build failure, consistent with the command exit status. The workflow's validator regression suite passed.

## Exact diagnostics

### Contract/specification action

```text
error: module `Prim.Native.Nat` has no `◌≡◌` that can be named from here
 --> tests/rattlelab/grid/specs/Lib.antt:4:44
4 | from Prim.Native.Nat use ℕ, ◌*◌, ◌<◌, ◌≤◌, ◌≡◌
                                             ^^^
found 1 error
```

This is a name-resolution failure in the Grid specs import. The checker did not establish the contracts or their associated generated proof obligations. The artifact does not report a generated `needs` field as accepted or rejected; those obligations are **not evaluated**. In particular, `StorageLengthMatches`, `AllWalkable`, `CellReadMatches`, `CellUpdated`, and `StorageUnchanged` remain unverified.

### Test theorem/type action

The test theorem action reported six ownership/drop errors. Each says a value without a `Drop` implementation is lost and must instead be passed on or have a suitable `Drop` derive/bound. Exact reported locations:

| Location | Checker context |
| --- | --- |
| `src/grid_tests.rt:9:9` | `Some(grid)` bound at line 7:14 |
| `src/grid_tests.rt:30:1` | `let mut grid` at line 16:13 |
| `src/grid_tests.rt:34:58` | `Grid::new(GridDimensions::new(0, 1))` at line 34:13 |
| `src/grid_tests.rt:35:60` | `Grid::new(GridDimensions::new(257, 1))` at line 35:13 |
| `src/grid_tests.rt:60:1` | `let mut grid` at line 37:13 |
| `src/grid_tests.rt:75:1` | `let mut grid` at line 64:13 |

The target did not reach a successful runtime test invocation. These test-source typing errors and the specification import error are the observed blockers; the current evidence does not show a rejection of the Grid semantic proof statements themselves.

## Obligation status

| Property / evidence | Status | Reason |
| --- | --- | --- |
| Indexing API and `set_obstacle` signature corrections | Reached, with no former diagnostics in this run | The build fails elsewhere; not an overall compile pass |
| Contract imports and Grid contract checking | Rejected | Equality operator cannot be named from `Prim.Native.Nat` in `specs/Lib.antt:4` |
| Generated Grid `needs` obligations | Not evaluated | Contract/spec stage failed before evidence for those fields was produced |
| `StorageLengthMatches` | Not evaluated | No successful contract/theorem evidence |
| `AllWalkable` | Not evaluated | No successful contract/theorem evidence |
| `CellReadMatches` | Not evaluated | No successful contract/theorem evidence |
| `CellUpdated` | Not evaluated | No successful contract/theorem evidence |
| `StorageUnchanged` | Not evaluated | No successful contract/theorem evidence |
| Test theorem/type checking | Rejected | Six ownership/drop errors in `grid_tests.rt` |
| Grid runtime tests | Not evaluated | Workflow gate skipped the runtime step after build/evidence failure |
| Compiler/vault integrity | Accepted | Archive and compiler hashes matched; compiler unchanged before/after |
| BEP/evidence validator | Accepted for failure evidence | Actual target failure was not misclassified as success |

## Preserved evidence and next step

The sanitized run artifact is locally retained under the ignored `research/artifacts/grid-validation-50890791748/` directory. It contains the stderr/stdout, BEP JSON, compiler hash records, resource samples and summary, source provenance, and validator logs. Do not add this artifact directory to Git.

The next source work should address the equality operator import using pinned upstream operator exports, and resolve test ownership according to actual Rattle `Drop`/ownership conventions. Then review the contracts and proof fields again. This report records the failed run only; it does not authorize another workflow dispatch.
