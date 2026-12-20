# Environment report

**Assessment date:** 2026-12-20
**Workspace:** local RattleLab project directory
**Upstream repository:** `https://github.com/anthropics/rattle`

## Machine

| Item | Observed |
| --- | --- |
| OS | macOS 15.8.3, Darwin 24.6.0, build 24H241 |
| CPU | Intel Core i5, 4 cores / 8 threads; x86_64 |
| RAM | 8 GB (reported by `system_profiler`) |
| Rust / Cargo | Not found on PATH |
| Git | `/usr/local/bin/git` (version not captured) |
| Bazel / Bazelisk | Not found on PATH |
| Clang | `/usr/bin/clang` (version not captured) |
| LLVM utilities | `llvm-config` not found |
| Node.js / npm | Node v22.14.0 and npm found |
| Network | GitHub DNS resolution failed during clone attempt |

No tools or packages were installed. `sysctl -n hw.memsize` was denied by the OS, so memory was read from `system_profiler SPHardwareDataType` instead. The source workspace was empty when inspected.

## Rattle's documented build requirements

The upstream Rattle README says its supported environment is x86-64 Linux with AVX2, at least 16 GiB RAM, around 10 GB disk, network access, GCC, and Bazelisk installed as `bazel`. A source bootstrap also requires rustup (including a pinned Rust nightly and the `x86_64-unknown-linux-musl` target), Bash 4.4+, GNU coreutils 8.31+, the x86 model checkout, and 32 GiB RAM. The README estimates four to six hours on 12 cores for bootstrap. Full tests are described as needing 32 GiB and 100 GB disk.

AnTT alone documents rustup, a C compiler, roughly 9 GiB memory, and about 15 minutes for its build; it has only been extensively tested on x86-64 Linux. Rattle's whole-toolchain requirements are the controlling constraint for this project.

## Compatibility result

This Mac has the same CPU family as Rattle's target but runs macOS, has half the minimum documented memory for execution and one quarter the bootstrap memory recommendation. Missing Rust/Cargo and Bazelisk are also blockers. Node/npm availability does not help compile Rattle. Native macOS compiler support is not documented; do not infer it from x86_64 hardware.

Sources: [Rattle README and build requirements](https://github.com/anthropics/rattle/blob/main/rattle/README.md), [AnTT README](https://github.com/anthropics/rattle/blob/main/antt/README.md).

## Phase 00.1 update

The preferred next environment is a private, native x86-64 Linux server accessed over SSH. The proposed 8-vCPU / 32-GB-RAM / 100-GB-SSD configuration matches upstream's 32-GiB bootstrap/test memory and 100-GB full-test disk guidance, though 8 vCPU is below the 12-core timing reference. Ubuntu 24.04 is plausible but not explicitly certified in the reviewed upstream README. Initial Codex shell requests to GitHub failed with `Could not resolve host: github.com`; the user then successfully cloned upstream from the Mac shell into `research/upstream`. The Codex execution environment could not resolve GitHub while the host shell could. No DNS settings were changed. The source is pinned at `3237c1496bb7566637d2bacf51c67d8c984d4e56`; source-level review is recorded in [Rattle research](rattle-research.md). No local build or proof validation has been performed. See [remote environment](remote-environment.md) and [installation plan](native-linux-installation.md).
