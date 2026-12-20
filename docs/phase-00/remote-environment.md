# Remote environment

## Proposed host assessment

The hybrid split is appropriate: keep editing, Rust, frontend, docs, and visualization on macOS; use an isolated native Linux host for Rattle builds, AnTT checks, and controlled comparisons. Docker and local VMs are out of scope.

| Proposed item | Assessment against upstream evidence |
| --- | --- |
| Ubuntu 24.04 LTS | Plausible Linux distribution, but the official README says x86-64 Linux and does not explicitly certify Ubuntu 24.04. Validate it on a disposable host before treating it as supported. |
| x86-64 AMD/Intel | Required architecture. CPU must expose AVX2. Verify with `lscpu` / `/proc/cpuinfo`; the vendor alone does not guarantee AVX2. |
| 8 vCPU | Likely workable, but slower than the README's 12-core timing reference. Upstream gives four to six hours for bootstrap on 12 cores; it does not state 8 cores as a minimum. |
| 32 GB RAM | Matches the documented source-bootstrap and full-test memory allowance. It is the minimum configuration we should accept for this plan, not evidence that every workload will always fit. |
| 100 GB SSD | Matches the README's full-test disk allowance. Keep free space available for checkouts, Bazel outputs/caches, and logs. |
| Network | Required for repository checkout and toolchain/dependency fetches. Restrict inbound access to SSH and the user's trusted source IP where possible. |
| Docker | Not required; upstream describes a native Linux build. |

The README's quick-start requirements are x86-64 Linux with AVX2, 16 GiB RAM, about 10 GB disk, network, GCC, and Bazelisk as `bazel`. Building Rattle from source takes four to six hours on 12 cores and requires 32 GiB RAM, rustup, Bash 4.4+, GNU coreutils 8.31+, and the adjacent `x86-model` checkout. Full tests are described as taking roughly 90 and 45 minutes on 12 cores and needing 32 GiB RAM and 100 GB disk. The proposed 32 GB / 100 GB host therefore fits the documented upper workflow, but 8 vCPU means slower builds/tests than the timing reference.

AnTT separately says its build needs rustup, a C compiler, about 9 GiB RAM, and about 15 minutes; only x86-64 Linux has been extensively tested. It pins a Rust nightly in its `rust-toolchain.toml`. Rattle's own bootstrap procedure is authoritative for building AnTT as part of the complete toolchain.

The pinned checkout makes the tool versions concrete: both Rattle Bazel version files select **9.3.1**; AnTT pins **Rust nightly-2026-08-15**; the root Bazel module pins rules_cc 0.2.18, rules_rust 0.74.0, bazel_skylib 1.9.0, platforms 1.1.0, and rules_shell 0.8.0. A C compiler is still required for AnTT's allocator build. The exact package manifest remains to be tested on a clean Ubuntu image.

## Dependencies and unresolved specifics

Upstream explicitly names GCC, Bash >=4.4, GNU coreutils >=8.31, rustup, Cargo, Bazelisk exposed as `bazel`, network, and the `x86-model` sibling checkout. On standard Ubuntu 24.04, Bash/coreutils versions are expected to satisfy those stated minimums, but confirm package versions on the actual image. A C compiler is required by AnTT's mimalloc build; GCC fulfills the stated compiler requirement in principle. Git is needed to clone the source. These are requirements, not a verified Ubuntu package manifest.

The checkout is now available and pinned in `research/upstream`; see [Rattle research](rattle-research.md). The repository's Bazel version, Rust toolchain, Bazel module versions, and outside-workspace integration are inspected. Remaining unknowns: Ubuntu package names beyond the explicitly named tools, system library headers, and whether extra packages are needed on a clean Ubuntu image. Validate these on an approved host before calling the package list complete.

## Security and operating practice

Use a dedicated unprivileged account, SSH keys, current OS security updates, and narrow SSH ingress. Do not expose the proof/build host or artifacts publicly. Do not share Bazel or AnTT caches with untrusted users/jobs: upstream explicitly warns that forged caches can undermine checks. Treat build scripts and test inputs as trusted repository input only. No server has been provisioned. Local clone access was provided by the user after Codex tool calls failed to resolve GitHub; no elevated clone or DNS changes were necessary.

Sources: [Rattle README](https://github.com/anthropics/rattle/blob/main/rattle/README.md), [AnTT README](https://github.com/anthropics/rattle/blob/main/antt/README.md), [repository security notes](https://github.com/anthropics/rattle).

## Zero-cost GitHub Actions option

The upstream-pinned community issue reports a complete bootstrap of commit `3237c1496` on a free GitHub-hosted x64 Linux runner: 4 vCPU, 15 GiB RAM, 24 GiB swap, 239 minutes, and matching stage 4/5 outputs. The resulting 111,869,920-byte compiler matched an independent build byte-for-byte; the reported SHA-256 is `f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0`. Other issue participants reported the same hash from independent machines. This is useful community evidence, not a RattleLab run or an official Anthropic binary.

GitHub's current standard hosted runner table distinguishes repository visibility: public repositories receive Ubuntu x64 with 4 CPU, 16 GB RAM, and 14 GB SSD; private repositories receive 2 CPU, 8 GB RAM, and 14 GB SSD. Public standard runners are free/unlimited; a GitHub Free private repository has a monthly included Actions allowance (currently listed as 2,000 minutes / $12 compute value) and 500 MB artifact storage. The maximum hosted job execution time is six hours. The community's 239-minute result fits, with about two hours of headroom, but private-runner performance at half the CPU and RAM is not evidenced. Swap is disk-backed and slower than RAM, and the 24 GiB swap file competes for local runner disk. GitHub's runner resource table does not promise AVX2, so the prepared workflow checks `/proc/cpuinfo` at runtime and records the host details.

The [unofficial `setup-rattle` action](https://github.com/CS21B043/setup-rattle) downloads an unofficial binary and checks its SHA-256 against a pinned value, fetches the exact upstream sources, adds swap, and can cache proof results. Its default supports the pinned commit. We are not using that path in the prepared workflow: it still asks us to trust a community-produced compiler and action code. Instead, the local draft fetches the official upstream source at the full pinned hash, runs upstream `bootstrap.sh`, checks the independently reported compiler hash, then runs the official `cat` proof-and-execution smoke test. It stores logs, source/toolchain metadata, compiler, and its hash as a short-retention Actions artifact. Artifact download is available through the run UI or `gh run download`; no SSH host or paid server is involved.

### Feasibility and privacy trade-off

This is a credible €0 route **if** the Actions runner has sufficient disk for the swap and bootstrap and the run completes inside six hours. There are two unresolved constraints: the published standard-runner disk is 14 GB while an issue participant measured about 20 GB for a compiler bootstrap plus image; and the successful 239-minute evidence used a public-repository 4-vCPU/15-GiB runner. The locally prepared workflow runs only for a private repository to keep logs and artifacts private. A private runner is documented at 2 vCPU/8 GB, and there is no evidence yet that this slower/smaller machine can complete in six hours. The first authorized run should therefore be treated as a gated feasibility attempt, with a preflight log, rather than a guaranteed successful build.

At the time of this report, the RattleLab workspace had no Git remote, so the workflow was a local draft. The repository setup and one execution are now separately authorized. Private standard-runner use draws from the account's included Actions compute amount; usage beyond that allowance may be billed. Confirm the active account's remaining allowance before dispatch. If the private runner fails its preflight or time limit, a public-runner path would expose workflow logs/artifacts publicly and would require a deliberate change to the privacy constraint. Larger runners are paid and are not part of the zero-cost recommendation.

Prepared workflow: [rattle-source-bootstrap.yml](../../.github/workflows/rattle-source-bootstrap.yml). It is manual-only, has read-only repository permissions, pins the full upstream commit, pins the artifact upload action by commit SHA, adds temporary swap only on the disposable runner, and retains artifacts for seven days. It has not been dispatched or validated remotely.

Sources: [Rattle issue #13: bootstrap and independent SHA-256 reports](https://github.com/anthropics/rattle/issues/13), [GitHub standard runner specs](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#choosing-github-hosted-runners), [GitHub Actions time and storage limits](https://docs.github.com/en/actions/reference/limits), [GitHub Actions included usage](https://docs.github.com/en/billing/reference/product-usage-included), [setup-rattle action](https://github.com/CS21B043/setup-rattle), [community runner workflow result](https://github.com/CS21B043/rattle-bench/actions/runs/50370021049).
