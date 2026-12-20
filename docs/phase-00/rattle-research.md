# Rattle research

## Source and revision

Official source: [anthropics/rattle](https://github.com/anthropics/rattle), cloned locally at `research/upstream`. Inspected commit: `3237c1496bb7566637d2bacf51c67d8c984d4e56` (`Initial release`, commit date 2026-12-17); checkout was clean on `main` tracking `origin/main`. The user's Mac shell successfully cloned it. Codex shell network requests had failed DNS resolution, so the connectivity blocker was specific to the Codex execution environment; no system DNS change or elevated clone was needed once the user supplied the local checkout.

## Architecture and build

Upstream describes Rattle as a Rust-like language with a compiler, program logic, standard library, and examples. It self-hosts: Cargo builds AnTT, AnTT runs an initial compiler, and Rattle rebuilds itself repeatedly. The final two optimized builds are compared byte-for-byte. Bazel/Bazelisk is used for documented examples and tests. The final compiler executable itself is not verified because it statically links AnTT and is built without checking proofs; upstream says compiler proofs are also rechecked with AnTT alone.

The claimed verified backend reasons about MIR and carries a theorem to executable output for programs without foreign code. The source-to-MIR frontend is trusted for correctness (though upstream says its memory safety is proven). This distinction matters: a verified backend does not establish that a source-level specification accurately captures intended behavior.

## Platform and target

The Rattle README explicitly says Rattle supports x86-64 Linux only. The AnTT README says AnTT has only been extensively tested on x86-64 Linux and makes no guarantee about other target compilation. The documented compiler bootstrap builds a static musl target `x86_64-unknown-linux-musl`. These are separate constraints: a Linux-targeted output does not establish that the compiler itself can be built and run on macOS.

## Language, contracts, and memory safety

Rattle is a Rust dialect, not a promise of complete Rust compatibility. It has function contracts: `requires` and `ensures` clauses contain AnTT propositions and do not execute at runtime. Verified callers must establish preconditions; a postcondition is guaranteed if a function returns. Attributes include `#[never_panics]` and `#[total]`. The guide notes a total function must terminate (assuming no thread starvation), and total code does no I/O. Thus termination and panic behavior need explicit treatment; a postcondition alone does not prove termination.

The repository README says verified unsafe code is checked along with other code and, for verified programs without foreign code, claims absence of undefined behavior. The standard library and language are described as incomplete. The official Rattle skill demonstrates vectors, slices, iteration, a `find` loop with postconditions, and a loop termination measure. It also identifies proof lemmas for lists, iterators, and hash maps. This establishes documented API/proof patterns, not that our grid implementation will compile without adaptation.

## AnTT and proof workflow

AnTT is a dependent type proof assistant with a small kernel, cubical type theory, and term-based proof helpers such as `omega`. The official AnTT skill describes `antt check` as accepting only if no holes or errors remain and warns that caches are trusted. AnTT's README lists trusted components including its fast kernel, serializer, cache, native extensions, several Rust crates, Rust toolchain, and elaborator/plugins. A slower kernel can recheck emitted core terms.

The official repository includes `skills/rattle/SKILL.md` and `skills/antt/SKILL.md`; these should be installed/read for implementation work after we can pin and inspect the checkout. Rattle's guide states contracts cannot directly call Rattle functions; mathematical counterparts/specifications are defined in AnTT. This means the executable algorithm and its mathematical model need a carefully reviewed connection.

## Evidence limits

This checkout contains two BFS-style maze programs: `rattle/tests/first_programs/maze` and `maze_solver`. They use `#![dialect(Rust)]`, and their BUILD files register ordinary output tests. `tests/first_programs/README.md` explicitly says these examples have no contract or proof by hand; their verdict says only that the program is safe and may still panic, loop forever, or print anything. The examples assume a solid outer wall so neighbor arithmetic stays inside the grid. They are useful as algorithm and library/API references, but do not prove boundary safety, collision avoidance, reachability, shortest-path correctness, or termination. No pathfinding proof or contract was found in the source search.

The repository additionally contains proof-bearing examples for a compiler, zlib, and ray tracer. These demonstrate proof techniques in their own domains. Source-level inspection is complete for primary build/docs/examples, but no compiler build or proof was run on this Mac.

## Build pins and project integration evidence

The checked-in `rattle/.bazelversion` and `rattle/tests/outside/.bazelversion` both pin Bazel `9.3.1`. `rattle/antt/rust-toolchain.toml` pins `nightly-2026-08-15` (minimal profile with Clippy and rustfmt). `rattle/MODULE.bazel` pins rules_cc `0.2.18`, rules_rust `0.74.0`, bazel_skylib `1.9.0`, platforms `1.1.0`, and rules_shell `0.8.0`, and declares the same Rust nightly toolchain. The outside-project example uses a Bazel `local_path_override` to the Rattle checkout and depends on `@rattle//library/std`.

Sources: [Rattle README](https://github.com/anthropics/rattle/blob/main/rattle/README.md), [Rattle guide](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md), [AnTT README](https://github.com/anthropics/rattle/blob/main/antt/README.md), [AnTT skill](https://github.com/anthropics/rattle/blob/main/skills/antt/SKILL.md), [Rattle skill](https://github.com/anthropics/rattle/blob/main/skills/rattle/SKILL.md), [repository overview and security considerations](https://github.com/anthropics/rattle).
