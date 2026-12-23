# ADR-001: Where the Code of the Game Lives

## Status

**Accepted** - 2026-12-23

## Background

`resources/components/game/` had grown to 69 modules, and only 20 of them were components. The rest
were pixel drawings, tilesheets, the canvas renderer, the controls and the sound, kept there because
a component used them.

## Context

[ADR-129](../ADR-129-app-folder-layout.md) gives each kind of code one home. It sends views and
components to `resources/`, and logic that belongs to no model to `app/services/`. A canvas game also
has two kinds of code the table does not name: drawings written as code, and the logic that runs
around the rules in the browser.

## Decision

| Code                                                                                    | Folder                       |
| --------------------------------------------------------------------------------------- | ---------------------------- |
| The rules: the engine, combat, trades, the town's map, the save                         | `app/services/game/`         |
| What plays them in a browser: input, sound, camera, frame renderer, options and lessons | `app/services/play/`         |
| Drawings, palettes, letters, tilesheets, and which tile goes in each place              | `resources/art/`             |
| `remix/component` components                                                            | `resources/components/game/` |

- A module under `resources/components/` exports a component. A function, a type or a drawing that a
  component needs lives in the folder of its own kind, also when only one component uses it.
- Imports go one way: components use `play`, `art` and `game`; `play` uses `art` and `game`; `art`
  uses `game`; and `game` uses none of the others. A test may import from any of them.
- A folder inside `resources/art/` groups the drawings of one place, such as `town/` and `interior/`,
  and its files drop the prefix: `town/wall.ts`.

## Consequences

### Positive

- The components' folder lists the screens and the pieces of the interface.
- The rules, how they are played and how they look can each be read and tested apart.

### Negative

- `game.tsx` is a component, but it still holds the loop of the game and most of its state. Taking
  that out is separate work.

### Neutral

- Imports between the folders use the `~/` aliases, and those inside one folder are relative.
