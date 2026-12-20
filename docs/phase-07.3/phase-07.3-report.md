# Phase 07.3 — Interactive Maze Builder

## Result

The Laboratory now supports preset scenarios and editable custom mazes while retaining the existing Rust adapter, request v1 contract and recorded trace playback. The frontend does not contain a replacement BFS. Rattle remains pending.

## Delivered modules

- **07.3.1:** Preset/custom modes, a default 12×12 empty maze, independent row and column sizes, quick presets (8, 12, 16, 24, 32), and contract maximum 256×256.
- **07.3.2:** Obstacle drawing/erasing, start and destination placement, drag painting, keyboard cell inspection/editing, clear/reset, and up to 20 undo/redo snapshots. A continuous drag is one history action. Resizing clamps endpoints and drops invalid/overlapping obstacles.
- **07.3.3:** Seeded `mulberry32` obstacle generation (`rattlelab-grid-v1`), editable 32-bit seed and density, and a new-seed action. Equal inputs reproduce the same map. Generation does not promise reachability.
- **07.3.4:** Contract-validated JSON file/paste import, JSON request export/copy, and fixture duplication. Invalid data reports an error and does not replace the maze. Only request data is serialized.
- **07.3.5:** The custom request is sent unchanged through the existing localhost Node adapter to the compiled Rust release binary. It retains actual metrics, runtime validation, JSONL trace playback, queue/parent/neighbor inspectors, and trace truncation reporting. Editing aborts execution and clears old evidence; stale responses are ignored.
- **07.3.6:** Added deterministic model tests, a frontend-to-API boundary test, real Rust adapter tests for reachable/unreachable custom maps, existing fixture regressions, and project documentation.

## Actual Rust execution

A separate direct run through `runTracedEngine` used a 7×5 request with a six-cell horizontal obstacle barrier between `(2, 0)` and `(2, 6)`. The compiled Rust binary returned `found`, 8 moves, 30 visited cells, max queue size 5, a complete 301-event trace and runtime validation `passed`. Its route went around the barrier via row 1. This is runtime evidence for that request, not a proof of general pathfinding properties.

A 5×3 request with a full-height obstacle barrier returned `unreachable`, null path and null moves. The trace ended in `search_completed`; runtime path validation was not applicable.

All six existing deterministic fixtures still ran through the release binary in both ordinary and traced adapter test paths.

## Checks

Commands run from `apps/web`:

- `npm run typecheck` — passed.
- `npm run lint` — passed after replacing render-time ref reads with React state for undo/redo control state.
- `npm test` — passed, 16 tests across 2 files.
- `npm run test:engine` — passed, 11 Node tests. This covers six fixtures, traced/untraced results, two custom requests, maximum-size input with a bounded trace, malformed/truncated trace handling, request validation, process failure, timeout and unavailable binary behavior.
- `npm run build` — passed; Vite transformed 2,266 modules.

No Rust source changed in this phase, so Rust formatting, Clippy and Cargo tests were not rerun.

## Browser review

The existing Chrome tab opened `http://127.0.0.1:5173`. A screenshot of the 12×12 custom editor was visually inspected: the editing controls, centered grid, endpoints, scrollable canvas surface and dark workspace were visible. During a Chrome drag check, the automation generated only sparse pointer events and painted two cells across a long drag. The editor was then changed to interpolate across skipped cells, so sparse events fill the segment. The browser host shifted focus to another user tab during hot reload; the updated drag behavior and the remaining browser scenarios could not be rechecked manually.

The screenshot API exposed an image for inspection but no repository file-write/export operation. Therefore no screenshot file could be saved as a repo artifact in this environment. Responsive desktop/mobile captures and manual browser checks for endpoint placement, engine playback, import/export, deterministic generation, and unreachable maps remain unverified manually. Automated tests and direct Rust execution passed as reported above.

## Rattle bootstrap

Read-only command `gh run view 50604173564 --repo kacmazm/rattle-bootstrap --json status,conclusion,url,updatedAt,headSha` returned:

- Status: `in_progress`
- Conclusion: none
- Head SHA: `6b8f1718330ec640db551e3fe5f464b7226c27c2`
- Updated at: `2026-12-20T08:52:18Z`
- URL: <https://github.com/kacmazm/rattle-bootstrap/actions/runs/50604173564>

No workflow was modified, canceled, restarted or triggered. No compiler or proof success is claimed.

## Known limitations

- Browser screenshots could not be persisted as repository artifacts through the available screenshot integration.
- Manual browser validation after the final drag interpolation fix and mobile responsive review remain outstanding.
- Large engine views are Canvas-backed beyond 1,024 cells. Cell inspection is available through canvas selection and coordinate text, rather than individual focusable cell buttons.
- Trace limits remain those of Phase 07.2; large searches may produce a visibly incomplete trace.
- Seeded generation can create an unreachable destination.
- The app and Rust adapter remain local-only; no deployment or static GitHub Pages integration was added.

## Files changed

- `apps/web/src/maze-request.ts`, `apps/web/src/maze-request.test.ts`
- `apps/web/src/components/MazeEditor.tsx`, `MazeGrid.tsx`, `LargeMazeGrid.tsx`
- `apps/web/src/pages/LaboratoryPage.tsx`, `apps/web/src/App.tsx`, `apps/web/src/types.ts`, `apps/web/src/styles.css`, `apps/web/src/App.test.tsx`
- `apps/web/server/engine-service.node-test.mjs`
- `README.md`
- `docs/phase-07.3/phase-07.3-report.md`, `docs/phase-07.3/maze-editor-architecture.md`

Phase 07.3 is complete for implementation and automated checks. Manual browser validation and saved screenshot artifacts remain open limitations; stop here for review before starting a later phase.
