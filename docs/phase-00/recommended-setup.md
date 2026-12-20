# Recommended setup

## Recommendation

Use a dedicated x86-64 Linux machine with AVX2, at least 32 GiB RAM, approximately 100 GB free disk for a full checkout/test workflow, network access, GCC, Bazelisk exposed as `bazel`, and rustup. The 32 GiB recommendation follows the documented source bootstrap and tests; 12 cores is the README's timing reference rather than a stated hard minimum. Keep the upstream compiler in a research checkout separate from RattleLab application code.

An external Linux host is the best fit for this Mac because the laptop has 8 GB RAM and upstream documents Linux only. An institution/company machine or rented x86-64 Linux development host avoids making the local laptop a memory-constrained VM host. Do not put credentials or untrusted build inputs in shared Bazel/AnTT caches; upstream warns against sharing caches across trust boundaries.

## Options considered

| Option | Advantages | Limitations and benchmark impact |
| --- | --- | --- |
| Native macOS build | Convenient editing and potentially direct local iteration | No official macOS support is documented; AnTT is only extensively tested on x86-64 Linux. A successful cross-compile is not established and would not prove native macOS execution. Not recommended without upstream evidence and a working experiment. |
| Linux VM on this Mac (UTM or equivalent) | Reproducible Linux userspace and x86-64 CPU family; can validate a Linux-only toolchain | Host has only 8 GB RAM, below even the documented 16 GiB use requirement and far below the 32 GiB bootstrap/test guidance. Virtualization also changes CPU, disk, and memory performance; benchmarks would describe the VM and its resource limits, not native Linux performance. No VM should be configured without explicit approval. |
| External x86-64 Linux machine | Matches documented OS/architecture; can satisfy memory and disk needs; meaningful reference environment | Requires access to another host and careful recording of CPU, kernel, compiler flags, and resource limits. Performance numbers apply to that host, not the Mac. Remote latency affects development but need not affect timed local execution if binaries and benchmark procedure are controlled. |

## Proposed reproducible record

When an approved host is available, record OS/kernel, CPU model/features (including AVX2), physical RAM, disk, Rust toolchain, Bazelisk/Bazel version, exact Rattle commit, build command, whether proofs were enabled, cache state, and resource limits. Separate proof-check time, compile time, and execution time. For Rust-versus-Rattle execution comparisons, build and run both on the same Linux host with equivalent optimization and input; do not compare a VM run against a native Mac run as if the hardware conditions matched. Keep correctness/proof results separate from performance measurements.

## Immediate next steps

1. Restore network access or provide an approved Linux checkout path; clone upstream and record `git rev-parse HEAD`.
2. Inspect the pinned checkout's build docs, examples, tests, skills, platform statements, and threat model.
3. Choose an external Linux host or request approval before configuring a VM.
4. On the supported host, build AnTT and Rattle with proofs enabled; first reproduce an upstream example.
5. Run a tiny, fixed-grid pathfinding feasibility spike and record actual accepted/rejected proof outputs. Do not claim Phase 01 readiness until this succeeds.

No software was installed and no VM was configured in Phase 00.
