# Technical limitations and blockers

## Confirmed blockers

- **No supported local host:** Rattle documents x86-64 Linux only. This machine runs macOS, even though its Intel CPU is x86_64.
- **Insufficient memory:** The machine has 8 GB. Upstream says at least 16 GiB for use, 32 GiB for source bootstrap, and 32 GiB / 100 GB disk for its full tests.
- **Toolchain absent:** Rust/Cargo and Bazel/Bazelisk are not on PATH. Installing them would still not resolve the OS and memory blockers.
- **Codex shell network restricted:** Codex `git ls-remote`, `curl`, and host lookup could not resolve `github.com`; the user's host shell successfully cloned the repo into the shared workspace. This isolates the earlier connectivity issue to the Codex execution environment, not the Mac's general host network. No DNS settings were changed.
- **No local build/proof result:** The checked-in sources and examples have been inspected, but no compiler build or Rattle proof has been run.
- **No VM configured:** No virtual machine was installed or configured. A local VM on an 8 GB host is below upstream's memory recommendation and would add virtualization overhead.
- **Remote preparation only:** No Ubuntu server has been purchased, provisioned, or configured. SSH cannot be validated until a host is explicitly approved and available.
- **Repeated GitHub DNS failure:** `git ls-remote`, `curl`, and the system host lookup failed to resolve `github.com`. No DNS/system settings were changed.

## Limits of the verification claim

Upstream labels Rattle and AnTT a research preview, says both have known holes and may have others, and says not to use them in production. AnTT currently trusts its production Rust implementation during bootstrap. Rattle's final executable is not itself verified. The front end is trusted to lower source to MIR correctly. Foreign-function contracts become axioms; a false one voids guarantees. The compiler/backend theorem and formal x86/Linux model also rely on environmental assumptions; model-to-real hardware equivalence is tested, not proved. Upstream documents stale-cache and custom-axiom hazards. Rattle builds made with `--unproved` explicitly provide no guarantees.

Therefore “mathematically proved” must always name the exact proposition, the proof checker/toolchain revision, and the boundary of the theorem. It does not mean the project as a whole, its UI, its specification, or physical robot behavior has been proved correct.

## Unknown until a supported-host experiment

- Whether any supported cross-compilation path can produce/run the compiler on macOS (none is documented in the reviewed README).
- Rattle collection and allocation support needed for the chosen BFS implementation.
- Whether the required graph-search proof is tractable with the current AnTT library and Rattle contract pipeline. The repo's Rust-dialect maze examples have no formal contracts/proofs.
- Actual compile, proof-check, runtime, and memory costs for our target algorithm.

The source checkout is pinned at `3237c1496bb7566637d2bacf51c67d8c984d4e56`; see [Rattle research](rattle-research.md) and [native Linux installation](native-linux-installation.md).

Sources: [Rattle README](https://github.com/anthropics/rattle/blob/main/rattle/README.md), [security considerations and open questions](https://github.com/anthropics/rattle), [Rattle threat model](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md), [AnTT trusted base](https://github.com/anthropics/rattle/blob/main/antt/README.md).
