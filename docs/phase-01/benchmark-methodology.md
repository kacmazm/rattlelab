# Benchmark methodology

No measurements have been made. This is the protocol to use after both engines exist and Rattle verification is available.

## Workload equivalence

- Feed both engines byte-identical versioned requests from `tests/fixtures/`.
- Use the same BFS semantics, obstacle interpretation, endpoint rules, and deterministic neighbor order.
- Check status, path validity, and shortest move count before accepting a timing sample. Equal-length paths may differ only if the tie-breaking contract changes; under the current contract, exact paths should match.
- Keep the algorithm core comparable. Report process startup and serialization separately from in-process search time.

## Environment controls

- Compile and execute both engines on the same x86-64 Linux runner and in the same workflow job, sequentially.
- Record the runner image, CPU model/features, vCPU count, memory, kernel, compiler/toolchain versions, commit IDs, optimization flags, and whether the Rattle binary was independently rebuilt or downloaded from a checksum-verified artifact.
- Never compare a native run with an emulated run as if hardware were equivalent.
- Use release/optimized builds for performance results, while retaining proof and checked-build results separately. State any mismatch in optimization or proof mode.
- Run paired measurements in alternating order where practical to reduce order and thermal bias. GitHub-hosted runner noise remains a limitation.

## Measurements and reporting

- Keep compiler/bootstrap time separate from algorithm execution time.
- Report per-fixture wall time, repeated sample count, median and spread; include process startup where measured.
- Record peak resident memory, binary size, and any proof-check duration as distinct measurements.
- Preserve raw samples, exact commands, logs, machine metadata, and checksums under `results/<run-id>/`.
- Do not fill missing values with estimates. Label failed, incomplete, or incomparable runs and keep them out of headline comparisons.
- Re-run only when explicitly authorized; never silently replace a failed run.

The final benchmark harness and statistical summary are not part of this foundation phase.
