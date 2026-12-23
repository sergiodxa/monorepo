# ADR-064: Street Numbers and Names

## Status

**Accepted** - 2026-12-23

## Context

Panels, bus lines and the street-use tool need to name a street rather than a segment id. The
user chose numbers by direction, as in Bogotá ("Calle EO5", "Avenida NS10"), with a name the
player gives coming after the number ("Avenida NS10 - Libertador"). The number never changes:
renaming, or joining two stretches under one name, changes only the name. Parking prices and
other street settings will be stored against the number, so it has to survive every road edit.

## Decision

- **A street** is segments joined straight through junctions along one axis: at a node, the
  segment leaving the opposite way, running the same way overall, continues the street. A
  segment runs along its longer extent, east–west on a tie.
- **Each segment stores its street's number** (`street`, "eo-5", "ns-10a") and its stretch's
  name (`name`). A split or a merge keeps both on the parts that hold the old segment's tiles,
  and tracing gives every new segment a number:
  - continuing a numbered street, it takes that street's number and name;
  - on the same row or column as a numbered street, it takes that number, as a city's street
    keeps its number across a gap;
  - otherwise, a number from its position: one every 7 tiles (70 m, the shortest block a grid
    lays) from the map's north edge for east–west streets and its west edge for north–south
    ones. When that number is taken, it takes the first free letter ("eo-5a").
- **Numbers never move:** a street keeps its number until its last segment is removed.
- **Names** are set with `name-street {segments, name}`, free, on segments the actor owns. The
  name is trimmed and at most 60 characters; an empty name leaves the number alone.
  `streetStretch` gives what a selection covers: the segments of the street sharing the name,
  or the whole numbered street when the stretch has none.
- **Suggestions:** `suggestStreetName(roads, list, kind, attempt)` picks from the country's list
  a name no stretch uses, putting groups that suit the road's kind first. Each attempt gives the
  next one. `streetNamesOf(world)` finds the country's list.
- **Diagonals** ("D3") wait for diagonal and curved streets, which will number a street as
  diagonal when its bearing is 22.5° or more off both axes.

## Consequences

- Saves from version 71 on store a number on every segment. Older saves number all their streets
  on load, which takes 87 ms at ten million residents. Numbers and names change nothing the game
  simulates, so old saves play the same.
- Numbering a new road reads only the nodes it touches: 14 ms at ten million residents, on top
  of tracing.
- A ten-million city from the experiments fixtures has 250 numbered streets, the highest number
  193, with none lettered.
- Numbers count from the map's edges, so a city in the middle of a large map starts at numbers
  above one.
