# ADR-061: Shaping Ground and Moving the River

## Status

**Accepted** - 2026-12-22

## Background

The player could only `grade` a rectangle to one height, and only where nothing stood on it. The
user asked for more: to raise and lower ground, flatten it, "tap on some ground and drag it to
extend that same level", and dig canals that move the river. On 2026-12-22 they approved a
proposal covering levelling, earth pricing, canals, closing a river reach, permits and limits.

## Context

- The map moves in 2 m steps on tiles 10 m across. Earthworks cost 12 a m³, and filling water
  costs 30 a m³ from its bed up. Filled ground becomes soft made ground.
- The river is two things:
  - its water tiles, which set the shore, intakes, outfalls, flood basins and waterside land
    value;
  - one flow figure, which every river intake shares.
- Flood risk, shore distance and intake checks already rebuild only when the land changes.
- The scenario opening grades a block with `grade`, so changing `grade` would change every new
  game.

## Decision

### Levelling

A new command, `shape-ground`, takes an area and a mode:

| Mode             | What the area does                             |
| ---------------- | ---------------------------------------------- |
| `level`          | takes a height, the pressed tile's on the page |
| `raise`, `lower` | moves a step                                   |
| `flatten`        | takes the average height of its land           |

`grade` keeps its behaviour.

- **The edge:** ground round the area slopes a step a tile back to the height it had. One step a
  tile is 1:5, a stable bank, so a new level never leaves a cliff.
- **What stays put:** roads, buildings, water that stays water, and land the actor does not
  govern keep their height. The rest ramps a step a tile to meet them, so every street and lot
  stays within a step of its neighbours and nothing is stranded.
- **Refusals:** the command is refused only when no tile of the area could move.
- **Floors:** digging stops a step above water beside it, so the river stays in its bed, and at
  the unconfined aquifer's head, so a pit does not flood. The preview names each tile held and
  why, so the page can highlight it.
- **Lines:** underground lines follow ground that moves a step. Where ground moves more, they
  are re-laid at their own price a metre.

### Earth pricing

Earth is priced per job, with no stockpile:

- earth cut and used as fill within the job: the earthworks price a m³;
- earth brought in or hauled away: 5/3 of it.

A balanced job is therefore the cheapest, as it is for a real builder, and the player manages no
stock.

### Later landings

These come after sanitation's river effects, since sewage on the river should exist before the
river can move:

- **Retaining walls:** a choice at the edge of a level, priced by the area of the wall's face.
  They keep the edge sharp on a tight lot.
- **Canals:** dug from water to water, as wide as the flow they carry, and riverside for intakes
  and outfalls. A road over a canal is civitas-transport's bridge. A canal across a standing road
  offers that bridge or is refused, so a crossing is solved once.
- **Closing a reach:**
  - The old bed is filled, and this is how the river moves.
  - It is allowed only when the water upstream still reaches the estuary another way.
  - It is refused when the river would leave the city's land at a different point, which
    protects neighbours downstream.
  - Before paying, the preview names every intake, outfall, reservoir main and well that loses
    its water, and every home that loses its sewer.
  - Joining a canal to the river or estuary, or closing a reach, needs the province's agreement,
    through the agreement registry.

## Consequences

- Players shape ground freely without breaking streets. A built-up area mostly holds still and
  shows why.
- Earth is cheaper moved within one job than imported, which rewards flattening over raising.
- A 120×120 drag previews in 10–17 ms on 1M and 10M cities, so the page can preview as the drag
  moves. The daily simulation pays nothing new.
- The "does the river still reach the estuary" check is to be measured at 10M before canals
  land.
- Saves need no migration for levelling. Canals reserve a save version when they land.
