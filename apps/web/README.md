# RattleLab Web

React, TypeScript, Vite and Tailwind laboratory UI. The Rust panel executes the repository's compiled release binary through the local Node adapter. Rattle remains unavailable until its compiler and verification environment are confirmed.

## Local development

```sh
CARGO_HOME=/private/tmp/rattlelab-cargo-phase02 \
RUSTUP_HOME=/private/tmp/rattlelab-rustup-phase02 \
PATH=/private/tmp/rattlelab-cargo-phase02/bin:$PATH \
cargo build --release --manifest-path ../../engines/rust/Cargo.toml

npm install
npm run dev:engine
# In another terminal:
npm run dev
```

The Rust adapter binds only to `http://127.0.0.1:4174`; Vite binds to `http://127.0.0.1:5173` and proxies `/api` locally. The default adapter binary is `../../engines/rust/target/release/rattlelab-rust`; override it with `RATTLELAB_RUST_BIN` if you build the release binary elsewhere. Build it from the repository root with the Phase 02 isolated toolchain (no global PATH changes):

```sh
CARGO_HOME=/private/tmp/rattlelab-cargo-phase02 \
RUSTUP_HOME=/private/tmp/rattlelab-rustup-phase02 \
PATH=/private/tmp/rattlelab-cargo-phase02/bin:$PATH \
cargo build --release --manifest-path engines/rust/Cargo.toml
```

Run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:engine`, and `npm run build` from this directory. The Node engine tests execute all six deterministic fixtures through the compiled Rust release binary.

The React client depends on a small JSON adapter interface, not Rust process details. A future WebAssembly or static GitHub Pages client can replace the transport implementation while keeping the shared request/result contracts. GitHub Pages itself cannot spawn the local native process.

See [`../../docs/phase-06.1/frontend-architecture.md`](../../docs/phase-06.1/frontend-architecture.md) for scope and evidence labels.

For the Phase 07.2 trace schema, transport limits, event semantics and timing separation, see [`../../docs/phase-07.2/trace-protocol.md`](../../docs/phase-07.2/trace-protocol.md) and [`../../docs/phase-07.2/phase-07.2-report.md`](../../docs/phase-07.2/phase-07.2-report.md).
