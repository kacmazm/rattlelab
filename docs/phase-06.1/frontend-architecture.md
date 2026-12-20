# Phase 06.1 — Frontend Architecture

## Scope

`apps/web` is a local React 19, TypeScript, Vite 8 and Tailwind CSS 4 application. Lucide provides interface icons and Prism React Renderer highlights the Rust source pane. The shell uses a small hash-based section switcher instead of adding a routing dependency.

The browser imports the six existing Phase 01 JSON fixture pairs and the Rust source files in Phase 02. It does not invoke a Rust binary, make a fake API request, execute Rattle, or display fabricated traces, proof statuses, or benchmark samples. The Rust grid path is explicitly presented as the checked-in fixture's expected result, not a live Rust engine response. Rattle is shown as unavailable while its toolchain validation remains pending.

## Sections

- **Laboratory:** fixture selection, side-by-side grid previews, cell inspection, properties marked not evaluated, empty execution metrics and run log. Copying the request and resetting the preview are local interactions; there is no Run button that implies an engine was run.
- **Source Code:** actual local Rust source with file selection, search and copy. The Rattle pane explains why no placeholder source is provided.
- **Contracts & Proofs:** separates runtime validation, test evidence, specifications and mechanically checked proofs; it does not claim a Rattle proof.
- **Fault Injection:** presents proposed mutations and what evidence could reveal them; no mutation is applied.
- **Benchmarks:** describes comparison methodology with empty measurements.
- **Build Provenance:** shows the last recorded status for workflow run 50604173564, the pinned source revision and the expected hash as a comparison target. The run status is a point-in-time note, not a live status API.
- **Learn:** explains evidence types and assumptions.
- **Experiment Report:** previews the selected fixture and can export an explicitly classified `fixture_preview_not_run` JSON document.

## Design and accessibility

The dark interface uses semantic CSS variables for surfaces, borders, text, pending states and accent colors. Layouts collapse from a desktop lab workspace to a single-column mobile view. Controls have labels, grid cells have accessible descriptions, keyboard focus is visible, and reduced-motion preferences are honored. Presentation mode hides shell chrome but keeps the fixture-only warning.

## Local commands

From `apps/web`:

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm run test
npm run build
```

The dev server binds to `127.0.0.1:5173`. The Vite filesystem allowlist permits imports from the project root so the UI can read shared fixtures and engine source without copying or modifying them.

## Limitations

- No engine process or backend integration exists.
- Cell selection inspects fixture input only. It does not animate BFS or populate a queue, parent map, or discovery trace.
- The build provenance view does not poll GitHub Actions.
- A browser preview is not a proof, test result, or benchmark.
- Dependency versions and the npm lockfile are local app setup; the project-wide preference remains pnpm, but pnpm is not installed in the current environment.
