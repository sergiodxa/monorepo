# ADR-002: Plain-JSON World State with Chunked Tile Layers

## Status

**Implemented** - 2026-12-20

## Background

A world must be saved to browser storage, posted between the worker and the page, cloned to
branch an experiment, and compared in tests. Its map has several tile layers that are mostly
empty (roads, zoning) or mostly uniform.

## Context

Class instances, `Map`s and typed arrays do not survive `JSON.stringify`, and a save tied to
class shapes breaks when the classes change. A dense array per layer costs the same for an
empty layer as for a full one.

## Decision

`WorldState` (`types.ts`) is plain JSON: territories, governments, accounts, buildings,
cohorts, events, ledger, meter, stats, random-stream states and layers. A save is exactly a
`WorldState`. At runtime `World` keeps cheaper live structures beside it (`TileLayer` objects,
an occupancy index, the road graph, live random streams) and rebuilds them on restore.

Each `TileLayer` holds one byte per tile in 32 × 32 chunks of `Uint8Array`, allocated on the
first write of a non-fill value. Saved, a layer is `{ width, height, chunkSize, fill, chunks }`,
each chunk base64-encoded under its `cx:cy` key, in sorted order.

## Consequences

### Positive

- **Saves, snapshots and branches are one operation**: `structuredClone` or `JSON.stringify`.
- **Sparse layers stay small**: an empty layer saves as no chunks.
- **Deterministic serialisation**: sorted keys make equal worlds produce equal JSON.

### Negative

- **One byte per tile** caps each layer at 256 codes (see ADR-009 for elevation).
- **Base64 adds a third** to each allocated chunk's size.

## Alternatives Considered

- **Dense arrays per layer**: simpler indexing, larger saves for sparse layers.
- **A binary save format**: smaller, but opaque to tests and harder to migrate.
