# RattleLab

RattleLab is a local engineering laboratory for comparing a conventional Rust BFS implementation with a future Rattle implementation. It keeps runtime tests, runtime validation, formal proofs and benchmarks as separate kinds of evidence.

## Current state

- The Rust reference engine is implemented and can be run from the Laboratory through the local Node adapter.
- The React app includes six deterministic fixture previews and an editable custom maze with seeded generation and request JSON import/export.
- Custom mazes use the same request v1 contract as the Rust engine. The UI renders the actual Rust result and bounded execution trace.
- The upstream Rattle compiler bootstrapped successfully at the pinned commit. A fresh Ubuntu runner also reused the preserved compiler artifact: its official cat target exited 0 and printed `hello`, with the compiler SHA-256 unchanged. The GitHub job is marked failed only because a final log assertion expected a progress string that was not emitted; see the reuse validation report.
- The Phase 03.1 coordinate foundation is mechanically checked on the pinned compiler: all six `flat_index` proof obligations were accepted, and the coordinate runtime test target passed on a fresh Linux runner. The Rattle BFS/pathfinding engine, pathfinding proofs and cross-language benchmark remain unimplemented; Rattle is still unavailable in the Laboratory.
- See the [bootstrap success report](docs/phase-00/bootstrap-success-report.md), [compiler reuse procedure](docs/phase-00/compiler-reuse.md) and [reuse validation evidence](docs/phase-00/compiler-reuse-validation.md).

## Local development

In separate terminals:

```sh
cd apps/web
npm run dev:engine
```

```sh
cd apps/web
npm run dev
```

Open `http://127.0.0.1:5173`. The local API binds to `127.0.0.1:4174` and invokes the Rust release binary. From the project root, rebuild it with `cargo build --release --manifest-path engines/rust/Cargo.toml` if the compatible Rust toolchain is available.

## Quality checks

```sh
cd apps/web
npm run typecheck
npm run lint
npm test
npm run test:engine
npm run build
```

## Project areas

- `apps/web/` — React UI and localhost Rust adapter.
- `engines/rust/` — Rust reference pathfinding engine.
- `contracts/` — shared JSON request and result schemas.
- `tests/fixtures/` — six deterministic requests and expected results.
- `docs/` — phase decisions, architecture and evidence reports.
- Local-only `research/upstream/`, `research/artifacts/` and `bootstrap-repo/` directories are excluded from this repository.

## License

RattleLab code and documentation are licensed under Apache-2.0; see [LICENSE](LICENSE) and [NOTICE](NOTICE). Dependency license identifiers and upstream attributions are recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The Rattle compiler and upstream source remain separate projects and are not included here.
