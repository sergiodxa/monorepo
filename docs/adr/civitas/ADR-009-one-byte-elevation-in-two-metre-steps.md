# ADR-009: One-Byte Elevation in Two-Metre Steps

## Status

**Implemented** - 2026-12-20 (a temporary simplification)

## Background

Elevation should influence construction cost, grading and where water sits. Until now the
elevation layer held unitless noise from 0 to 255.

## Context

Every tile layer stores one byte per tile (ADR-002). Giving elevation units within that budget
means choosing a step: finer steps cap the relief lower.

## Decision

The elevation layer stores levels of `elevationStep` metres (2 by default), so it spans 0 to 510
m. Sea level is 0. Grading a tile to a new level is priced per level as `earthworks`, and raising
water to land as `reclamation`. A road climbs at most one step between consecutive tiles.
Version 2 saves migrate their noise into a 4–35 m relief.

## Consequences

### Positive

- **No storage change**: elevation stays a one-byte chunked layer.
- **Enough relief for a city map**: 510 m covers plains, hills and river valleys.

### Negative

- **Two-metre terraces**: gentle slopes quantise into steps.
- **A 510 m ceiling**: mountainous scenarios do not fit.

## Alternatives Considered

- **A 16-bit layer**: centimetre-to-metre resolution and thousands of metres of relief, at
  twice the storage and a second layer type.
- **A configurable step per scenario**: keeps one byte while letting a mountain scenario
  choose 10 m steps; possible later through `elevationStep`.
- **Float elevation**: exact, but large and non-deterministic to serialise.

## Notes

Revisit when a scenario needs more relief or finer slopes; the 16-bit layer is the likely
replacement.
