# Native Linux installation plan

**Status: source-checked, not executed.** The pinned source is `research/upstream` at commit `3237c1496bb7566637d2bacf51c67d8c984d4e56`. No server is available. Commands below follow the actual checkout; OS package installation is not run here.

For a no-cost hosted attempt, see the local manual-only [GitHub Actions workflow](../../.github/workflows/rattle-source-bootstrap.yml) and its feasibility notes in [remote environment](remote-environment.md#zero-cost-github-actions-option). It builds official source, unlike the community prebuilt installer.

## Before installing

On the chosen host, verify the OS, architecture, AVX2, RAM, disk, and tool versions:

```sh
cat /etc/os-release
uname -m
lscpu
free -h
df -h
bash --version
ls --version | head -1
gcc --version
```

Require `x86_64`, AVX2, 32 GiB RAM for source bootstrap/full tests, and about 100 GB available disk for the full test set. Ubuntu 24.04 is proposed but is not explicitly named as a certified distribution upstream.

## Requirements and checked-in pins

Install the distribution's packages providing GCC, Git, Bash >=4.4, and GNU coreutils >=8.31; install rustup and Bazelisk so the executable is available as `bazel`. `rattle/.bazelversion` pins Bazel 9.3.1. `antt/rust-toolchain.toml` pins nightly-2026-08-15. `rattle/MODULE.bazel` pins rules_cc 0.2.18, rules_rust 0.74.0, bazel_skylib 1.9.0, platforms 1.1.0, and rules_shell 0.8.0. AnTT needs a C compiler for mimalloc. Ubuntu package names are an operator mapping of those requirements, not a list supplied upstream; validate the package versions on a clean image. Avoid a `curl | sh` pattern; use official installer instructions and verify checksums/signatures where published.

Clone the exact official repository after connectivity is confirmed and record the commit before building:

```sh
git clone https://github.com/anthropics/rattle.git
cd rattle
git rev-parse HEAD
```

The checkout includes `x86-model/`, and `rattle/bootstrap/steps.sh` reads it as `../x86-model` while checking model hashes against `rattle/logic/linux/table/model.lock`. Preserve the pinned monorepo revision; do not independently update the model.

## Official source bootstrap

From the repository's `rattle/` directory, the README documents:

```sh
cd rattle
(cd ../antt && rustup target add x86_64-unknown-linux-musl)
./bootstrap.sh
```

This builds AnTT with Cargo, invokes AnTT for the first compiler, then self-hosts several times and checks that the final two O3 builds match byte-for-byte. The documented output is `rattle/build/rattle`. Upstream estimates four to six hours on 12 cores with 32 GiB RAM; on the proposed 8-vCPU host expect a longer duration, not a guaranteed proportional estimate. Capture output and exit status in a timestamped log when running; none has run yet.

## Official smoke checks and proof checks

After the bootstrap reports success, run the README's first end-to-end example from `rattle/`:

```sh
printf 'hello\n' | bazel run //tests/programs/cat
```

The README describes this as proving and running a program that copies its input. Record stdout, stderr, command exit code, commit hash, and tool versions. A successful command is the first smoke result; no result is claimed in this report.

The repository README also documents these broader checks:

```sh
bazel test //tests/runner/stack:stack_test
bazel test --define checked=off //...
bazel test //compiler:proved //compiler:verdicts
```

Full tests have substantial cost: upstream estimates about 90 and 45 minutes on 12 cores and recommends 32 GiB RAM and 100 GB disk. Run only after reviewing the test guidance in the pinned checkout. `checked=off` in that command concerns the test suite configuration; it must not be reported as a verified application result. For verification evidence, preserve the exit code and verdict output from a proof-enabled build. Never substitute `rattle build --unproved`, which the README explicitly says provides no guarantees.

## First project-level verification

The checkout includes BFS-style maze programs under `rattle/tests/first_programs/maze` and `maze_solver`. They use `#![dialect(Rust)]` and ordinary `program_test`; the directory README says there is no contract or handwritten proof, and the verdict establishes only safety. They are runtime algorithm examples, not verification results. For a first project-level proof, create a separate minimal Rattle crate using the checkout's `tests/outside` module pattern and a small contract. A proof-enabled successful build is required before claiming any RattleLab property has been verified. The official `cat` smoke test establishes the upstream toolchain flow, not the maze algorithm.

## Not yet reproducible

This plan does not invent a complete Ubuntu package manifest, expected log strings, or proof output. Execute on an approved host and append actual results rather than predicted outputs. All commands remain unexecuted.

Sources: [Rattle build, tests, and requirements](https://github.com/anthropics/rattle/blob/main/rattle/README.md), [AnTT build requirements](https://github.com/anthropics/rattle/blob/main/antt/README.md), [outside-project examples reference](https://github.com/anthropics/rattle/blob/main/rattle/README.md).
