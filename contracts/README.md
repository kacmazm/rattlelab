# Shared engine contract

`pathfinding-request.schema.json` and `pathfinding-result.schema.json` define protocol version 1 for both future engines. The schemas describe JSON shape; runtime validation must also check coordinate bounds, endpoint walkability, and obstacle uniqueness. The shared semantics and limits are recorded in `docs/architecture.md`.

These schemas do not imply an available JSON parser in Rattle. Adapter feasibility must be checked before choosing an implementation protocol.
