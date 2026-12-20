# Phase 07.2 — Rust execution trace

## Transport and versioning

Pathfinding request/result stay at schema version 1. Trace records are independently versioned with `trace_version: 1` and specified by [`contracts/pathfinding-trace.schema.json`](../../contracts/pathfinding-trace.schema.json).

The Rust CLI accepts opt-in `--trace-jsonl <private-temp-file> --trace-limit-bytes <n>` flags. JSON result remains the only stdout payload; metrics and trace metadata stay on stderr; event JSONL is written to an adapter-created temporary file. The Node service reads and validates that file after process completion, then removes its temporary directory. This portable file transport avoids coupling to Unix-only file descriptor plumbing and allows the normal stdout/result protocol to remain unchanged. The UI plays the recorded trace after execution; it is not a live stream.

The trace writer is capped at 16 MiB and 150,000 events by default. It preserves room for a terminal `search_completed` event and reports `trace_truncated` and `dropped_event_count`. The adapter accepts at most 2 MiB of request JSON, at most 4 MiB of result stdout, 64 KiB of stderr, 16 MiB of trace data, and 64 KiB per trace line. The React client receives only the already bounded, schema-validated event list. Runs time out after 10 seconds and request cancellation kills the child process. Each run uses a unique temporary directory.

## Event sequence

Every JSONL record has a zero-based contiguous `sequence` number. Event records come from the traced Rust BFS loop and include initialization, discovery, enqueue/dequeue, processing, each neighbor evaluation, parent assignment, destination discovery, path reconstruction steps, and completion. Neighbor candidates retain signed coordinates so out-of-grid rejections can be represented explicitly.

An actual `obstacle-detour` result from the rebuilt release binary:

```json
{"trace_version":1,"sequence":3,"event":{"type":"queue_dequeued","data":{"position":{"row":2,"col":0},"queue_size":0}}}
{"trace_version":1,"sequence":5,"event":{"type":"neighbor_evaluated","data":{"from":{"row":2,"col":0},"candidate":{"row":1,"col":0},"decision":"accepted","reason":"accepted"}}}
{"trace_version":1,"sequence":218,"event":{"type":"search_completed","data":{"status":"found","path_length":6,"visited_cell_count":22,"max_queue_size":5,"trace_truncated":false,"dropped_event_count":0}}}
```

The complete run contained 219 events and 31,647 trace bytes. Its request/result v1 output remains the existing Rust protocol.

## Playback semantics

The frontend folds recorded events up to the selected timeline index to render cell states, queue contents, parent assignments and the active neighbor. Timeline pacing (0.5×–4×), stepping, restart and scrubbing are UI playback operations; their duration is not algorithm time. The queue preview is limited to 48 visible entries and the parent panel to 40 recent assignments, while the trace retains up to its configured bounds.

The service executes an uninstrumented run and a traced run and requires their result JSON objects to match. The displayed uninstrumented algorithm time, instrumented algorithm time and trace collection time come from those respective process metrics. The traced sample is explicitly excluded from benchmark comparisons. These measurements are local observations, not comparative benchmark evidence.

Runtime path validation remains distinct from formal verification. A found-path runtime validator result does not establish termination for all inputs, correctness of all unreachable outcomes, or global shortest-path optimality.
