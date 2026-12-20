# Maze editor architecture

## Request model

Custom mazes are plain `PathfindingRequest` v1 values. Generator seed and generator version are editor metadata; they are not added to the engine contract. The same current request is passed to the localhost Rust API, and no TypeScript BFS or simulated path result exists.

`maze-request.ts` owns contract-level checks, default creation, safe resize behavior, fixture copying, seeded generation and JSON parsing. Import validates the full v1 shape and semantic constraints before applying any state change. A failed import leaves the current maze untouched. File and pasted inputs are capped at 2 MiB. Export serializes the request only, never execution, trace or proof data.

## Editing and invalidation

`MazeEditor` is a controlled editor over the application-owned custom request. Canvas pointer gestures paint or erase a segment and produce one history entry. Sparse pointer events are joined by grid-cell interpolation. Keyboard arrows move the inspection cell; Space or Enter applies the selected tool. Endpoints are protected from obstacle placement, endpoint placement removes an obstacle from that cell, and equal endpoints are allowed. Resizing clamps endpoints and removes obstacles that are out of bounds or overlap the resulting endpoints.

Every edit calls the app's single request-change handler. It aborts the current API request, advances its sequence guard, and clears execution, validation and trace state. Late responses from an older request cannot replace the current maze state. Preset requests are cloned before they enter custom mode and remain unchanged.

Undo history is capped at 20 snapshots. Continuous painting is one snapshot; keyboard cell edits are individual snapshots. Random maps use `mulberry32` and generator version `rattlelab-grid-v1`; generation is deterministic for the same dimensions, seed and density. Solvability is not guaranteed or tested during generation.

## Rendering

- The custom editor always uses Canvas, so editing a 256×256 map does not create 65,536 React elements. The editor viewport scrolls, and cell zoom ranges from 6 to 32 CSS pixels.
- The engine visualization retains the existing accessible per-cell buttons for maps up to 1,024 cells. Larger maps use `LargeMazeGrid`, which draws obstacle, route, trace state, selected cell and endpoints to Canvas. Pointer click and arrow keys inspect a selected cell.
- Canvas backing resolution is limited to 16 million pixels and at most 2× device pixel ratio. This bounds backing-store allocation at the maximum 256×256 map.
- Trace collection continues to use the existing adapter limit (16 MiB and 150,000 events). The UI reports truncation/incomplete trace evidence through the Phase 07.2 trace state; it does not silently represent a truncated trace as complete.

The large-map visualization is intentionally less detailed than the small-grid button view. It does not expose an individual focusable DOM element for each cell; the grid-level Canvas announces the selected coordinate and cell type. Rendering is bounded, but no performance benchmark was run in this phase.

## Evidence boundaries

The Rust process result and runtime validator are actual execution evidence. Fixture expectation files remain labeled as expected results. A seeded layout is input generation, not a pathfinding result. The Rattle panel stays pending, and runtime checks do not establish universal properties or formal proofs.
