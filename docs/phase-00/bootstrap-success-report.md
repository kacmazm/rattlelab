# Phase 00 — Successful Rattle bootstrap review

## Run result

Read-only GitHub CLI review of `kacmazm/rattle-bootstrap` run `50604173564` reported `completed / success`, head SHA `6b8f1718330ec640db551e3fe5f464b7226c27c2`, and nine successful job steps. The run URL is <https://github.com/kacmazm/rattle-bootstrap/actions/runs/50604173564>.

The `bootstrap` job ran from `2026-12-20T08:52:17Z` through `2026-12-20T13:20:15Z` (4h 27m 58s). The compiler bootstrap step ran 4h 18m 27s. The official proof and execution smoke step ran 9m 4s. No build or workflow was rerun as part of this review.

The pinned official source was `anthropics/rattle` commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`. The checkout’s `.bazelversion` is 9.3.1 and AnTT’s `rust-toolchain.toml` pins `nightly-2026-08-15`. Runner preflight reported Ubuntu 24.04.5, x86-64, AMD EPYC 9V45, four vCPU, AVX2, and about 15.6 GiB RAM. The workflow configured an additional 24 GiB swap file alongside the runner’s 3 GiB swap. Resource samples recorded 516 samples, a minimum `MemAvailable` of about 7.71 GiB, and no measurable swap use in the periodic samples. Preflight observed about 84.8 GiB free on the measured filesystem.

## Bootstrap stage evidence

The official `rattle/bootstrap/README.md` defines Stage 0 (Cargo builds AnTT), Stage 1 (AnTT builds an initial compiler), Stage 2 (Stage 1 builds the full compiler), Stage 3 (development build), Stage 4 (optimized build) and Stage 5 (another optimized build). The captured upstream `bootstrap.log` reached all stages and states:

> Stages 4 and 5 are equal. The compiler is build/rattle, and no theorem covers it.

This is successful bootstrap-stage convergence: the final two optimized compiler outputs matched byte for byte. It is not a theorem proving the compiler executable correct. Upstream’s `rattle/README.md` also says the final bootstrapped executable is not verified because it statically links the Rust AnTT implementation and is built without checking proofs.

## Hash and downloaded artifact verification

GitHub reported artifact ID `17368101314`, name `rattle-bootstrap-50604173564`, size 46,679,687 bytes (44.5 MiB), and expiration `2026-12-27T13:20:02Z`.

- GitHub artifact ZIP digest: `40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc`.
- Independently computed local ZIP SHA-256: the same value; ZIP integrity check found no corrupt entries.
- Workflow’s expected compiler digest: `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`.
- SHA-256 independently computed for the extracted `rattle` binary: the same value.

The downloaded 44.5 MiB archive is [research/artifacts/rattle-bootstrap-50604173564.zip](../../research/artifacts/rattle-bootstrap-50604173564.zip). Its 14 original files are extracted under `research/artifacts/rattle-bootstrap-50604173564/`; `workflow.log` was separately fetched with `gh run view --log`. [INVENTORY.md](../../research/artifacts/rattle-bootstrap-50604173564/INVENTORY.md) lists the full local file inventory, byte lengths and local SHA-256 values.

The compiler file is 111,869,920 bytes. macOS `file` identifies it as an x86-64 ELF 64-bit static PIE. A read-only ELF header/program/dynamic-section inspection found no `PT_INTERP` or `DT_NEEDED` entries. This supports that it has no dynamically linked shared-library dependencies; it does not demonstrate that the binary runs on a fresh Linux host. The compiler was not executed on macOS.

## Official proof and execution smoke evidence

The workflow ran the upstream documented `printf 'hello\n' | bazel run //tests/programs/cat` command. `cat-smoke.log` reports 59 successful Bazel actions, including checks of the logic, library contracts, core/std theorems, typing, and the `cat` verdict. The built Rattle program ran and printed `hello`; the command exited successfully.

This confirms that the official smoke target and its included proof checks completed on that runner. It is not a proof of the compiler itself, a proof about RattleLab’s BFS, or proof of general shortest-path behavior.

## Artifact contents and reuse boundary

The artifact ZIP has 14 members: `rattle`, `LICENSE`, `NOTICE`, stage/compiler and smoke logs/results, runner/resource diagnostics, and the compiler checksum. It does not contain a Bazel output cache, the upstream source tree, the Rattle standard library, proof caches, Rust/Bazel toolchains, or a complete build environment.

The `rattle` executable appears self-contained for dynamic linking, but the upstream Bazel workspace expects it at `rattle/build/rattle` (`rattle/BUILD.bazel` has a `bootstrapped` target sourced from that path). A user also needs the matching pinned source checkout, its library/specification files, Bazelisk/Bazel and the normal network-accessible Bazel dependencies. [compiler-reuse.md](compiler-reuse.md) gives a non-executed procedure to test this on a fresh Linux x86-64 runner.

**Compiler reuse has not been tested.** Do not treat the successful initial build or ELF metadata inspection as evidence that the binary can be reused in another runner or with a different source revision. Rattle remains unavailable in the Laboratory until that separate test and the project-specific verification work are approved and complete.

## Storage recommendation

GitHub retains this Actions artifact for only seven days, until `2026-12-27T13:20:02Z`. The ZIP and extracted files are now preserved locally under `research/artifacts/`. Keep the ZIP and inventory/checksums together, and copy them to an encrypted offline backup for durable recovery. A GitHub Release asset or another durable remote mirror would extend availability, but would publish a compiler binary; that action was not taken and needs separate approval.

## Read-only commands used

```sh
gh run view 50604173564 --repo kacmazm/rattle-bootstrap --json status,conclusion,url,updatedAt,headSha,createdAt,startedAt,jobs
gh api repos/kacmazm/rattle-bootstrap/actions/runs/50604173564/artifacts
gh run download 50604173564 --repo kacmazm/rattle-bootstrap --name rattle-bootstrap-50604173564 --dir research/artifacts/rattle-bootstrap-50604173564
gh run view 50604173564 --repo kacmazm/rattle-bootstrap --log
```

No workflow was triggered, canceled or modified. No release was created. No Linux binary was executed on macOS, and Phase 03 was not started.
