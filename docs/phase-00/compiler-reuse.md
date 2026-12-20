# Reusing the bootstrapped compiler

## What is and is not in the artifact

The artifact contains the `rattle` executable, licenses/notices and run diagnostics. The 111,869,920-byte executable is ELF64 x86-64 static PIE; an offline header and dynamic-table inspection found no ELF interpreter and no `DT_NEEDED` libraries. Thus it has no dynamic shared-library runtime dependencies in the inspected binary metadata. It still requires Linux x86-64 and a compatible kernel/CPU; macOS cannot run it natively.

The artifact does **not** contain the matching source tree, standard library, AnTT source/specification files, Bazel rules, proof caches, Bazel cache or toolchain installation. Upstream `rattle/BUILD.bazel` expects the compiler at `rattle/build/rattle`, while the upstream source tree supplies the libraries and Bazel rules. Upstream’s documented first target also asks Bazel to check core/std contracts and theorems before running `cat`.

Conclusion: the artifact is a compiler executable whose identity is verified by checksum, not a full offline SDK or complete build environment. Reuse was demonstrated on one fresh Ubuntu 24.04 x86-64 GitHub runner with the exact pinned checkout: the upstream `cat` target and proof-related actions succeeded, it printed `hello`, and the compiler hash was unchanged. This is limited evidence for this compiler/source/runner combination, not broad portability or compiler correctness. Do not copy this binary into a macOS process.

## Prepared procedure for a fresh GitHub Actions Linux runner

The commands below are a procedure for a later, separately approved smoke run. They have not been run on a fresh runner. They deliberately do not call `bootstrap.sh`.

Requirements are based on this successful run and the pinned upstream docs: Linux x86-64 with AVX2, at least four vCPU, approximately 16 GiB RAM plus swap, adequate free disk, Git, Bash, GNU coreutils, GCC, Bazelisk available as `bazel`, and network access for Bazel dependencies. This run's checkout pins Bazel 9.3.1 in `rattle/.bazelversion`; the runner's preflight Bazelisk initially reported 9.4.0, then Bazelisk downloaded and used the pinned 9.3.1 for the smoke target. The bootstrap itself additionally needed Rust nightly `2026-08-15`, Cargo/rustup, and a 24 GiB temporary swap file; those Rust/bootstrap steps are not needed merely to place the already-built compiler, but only the observed Bazel cat smoke test can determine the exact requirements for reuse.

For a workflow located in `kacmazm/rattle-bootstrap`, the minimal token access for downloading a previous run’s artifact is `actions: read`. If using another repository, cross-repository artifact access and token scope must be arranged deliberately. `GH_TOKEN` should be provided by the workflow runtime, never committed or printed.

```bash
set -euo pipefail

RUN_ID=50604173564
ARTIFACT_ID=17368101314
UPSTREAM_COMMIT=3237c1496bb7566637d2bacf51c67d8c984d4e56
ARTIFACT_SHA256=40da9c548be6b7dec888875ae3464b4a00590616942bba2642551685bffb39cc
COMPILER_SHA256=f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0

case "$(uname -m)" in x86_64) ;; *) echo 'Requires x86_64 Linux' >&2; exit 1 ;; esac
grep -qw avx2 /proc/cpuinfo || { echo 'AVX2 is required' >&2; exit 1; }

mkdir -p "$RUNNER_TEMP/rattlelab-reuse/artifact" "$RUNNER_TEMP/rattlelab-reuse/source"
archive="$RUNNER_TEMP/rattlelab-reuse/rattle-bootstrap.zip"
gh api -H 'Accept: application/vnd.github+json' \
  "repos/kacmazm/rattle-bootstrap/actions/artifacts/${ARTIFACT_ID}/zip" > "$archive"
echo "$ARTIFACT_SHA256  $archive" | sha256sum --check
unzip -q "$archive" -d "$RUNNER_TEMP/rattlelab-reuse/artifact"
echo "$COMPILER_SHA256  $RUNNER_TEMP/rattlelab-reuse/artifact/rattle" | sha256sum --check

src="$RUNNER_TEMP/rattlelab-reuse/source/upstream"
git init -q "$src"
git -C "$src" remote add origin https://github.com/anthropics/rattle.git
git -C "$src" fetch --depth 1 origin "$UPSTREAM_COMMIT"
git -C "$src" checkout --detach FETCH_HEAD
test "$(git -C "$src" rev-parse HEAD)" = "$UPSTREAM_COMMIT"

mkdir -p "$src/rattle/build"
install -m 0755 "$RUNNER_TEMP/rattlelab-reuse/artifact/rattle" "$src/rattle/build/rattle"
cd "$src/rattle"
printf 'hello\n' | bazel --output_user_root="$RUNNER_TEMP/rattlelab-reuse/bazel-output" run //tests/programs/cat
```

The expected smoke stdout is `hello` and Bazel must exit 0. Save the command output and resource data as evidence. A successful reuse test would show that this artifact, with this checkout and runner, avoids bootstrap; it would not establish portability to other Linux distributions/architectures or correctness of the compiler itself. The build-provenance page should keep reuse untested until such a run actually completes.

**Timing:** the source artifact expires `2026-12-27T13:20:02Z`. This procedure using the GitHub Actions artifact URL will fail after that expiration. The already downloaded local archive remains available at `research/artifacts/rattle-bootstrap-50604173564.zip`. Its durable encrypted backup remains to be made; see [Phase 00 closeout](closeout-report.md).

## Durable storage

For now, retain the local ZIP, extracted folder and inventory/checksum files together and make an encrypted offline backup. The Actions artifact is temporary. A GitHub Release asset or a trusted object-storage mirror would be durable, but publishing or uploading the executable needs separate approval and is intentionally not performed here. Do not rely on an unverified community binary or a cache from an untrusted workflow.
