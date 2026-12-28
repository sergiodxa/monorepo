# AGENTS.md — rts-game

Instructions for working in this app. The root `AGENTS.md` still applies.

## How it fits together

- `app/services/engine/` is the engine. `Match.step()` advances one tick of 1/20 s; `Match.give(player,
  command)` is the only way in, for people and computers alike.
- `app/services/engine/extensions/` has one file for each mechanic. `ALWAYS` in its `index.ts` lists what
  every match has, and `OPTIONAL` what a pack asks for by id.
- `app/services/packs/<game>/` is a game as data: `entities.ts`, `looks.ts`, and the rest in `index.ts`.
- `app/services/play/` plays a match in a browser: camera, input, selection, drawing and `hud.ts`, which
  says what the panels show.
- `resources/art/` turns the looks of a pack into sheets of sprites with `@sdxc/raster`.
- `resources/components/game/` holds only components.

## Rules

- MUST keep the engine free of the DOM, the clock, `Math.random` and fractions in what a match keeps:
  positions are integers of 1024 for each tile. The same seed and commands always give the same match.
- MUST keep everything a match needs in entities, players and `shared` as plain data, so `snapshot()` can
  copy it. A `WeakMap` by world may only hold what can be computed again.
- MUST keep the names of units, resources and factions out of the engine and of `play/`; they belong to
  a pack. Something a game needs and data cannot say is a new extension or a new field of the pack.
- MUST check a new field of a pack that names something, so its author is told when it leads nowhere;
  a capability does it with `names`, `resources` and `looks`.
- MUST ask the grid with a `Walker` (`walkerOf`), whose side opens its own gates, and measure buildings by
  `areaOf` or `footprintOf`, since one may be no square and be turned.
- MUST draw an entity by `lookOf` or `lookAlone`: the look its pack names may have only variants, as a
  gate's does.
- MUST add a rule with a test that plays it through commands and `step()`, on the bare ground of
  `app/test/arena.ts`.
- MUST write the texts of a pack and of the page in English and Rioplatense Spanish.
- MUST use names and drawings of our own, never those of a published game or film.
- MUST read the start form in the capture phase of `input`: a control with `value` or `checked` is set
  back to it before the event reaches the form.
