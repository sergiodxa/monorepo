# Dungeon Builder

A prototype of a game where a mage digs a dungeon around a source of éter and watches adventurers enter it.

It has no production URL yet: it runs locally at `/game`.

## Development

1. Run `bun install` at the root of the repository.
2. Run `bun run dev` here to start it at http://localhost:3016/game.

## What it has

- Floors of rock to dig, with rooms made by a chest or a nest. The core moves down with each new floor, and
  deeper floors give more éter.
- Spikes and a sticky floor; goblins, skeletons and trolls.
- Groups of warriors, mages, thieves and clerics who come without warning, and those who escape may return.
- Pause and three speeds, with building at any time. In English and Spanish, by the language of the browser.

Games are kept in the browser: by hand from the menu, and by themselves every minute. The game is made for a
computer or an iPad.

The city, research, spells, batteries and evolutions are not there yet.

## Routes

| Route   | Purpose  |
| ------- | -------- |
| `/game` | The game |

## Scripts

| Script          | Purpose                         |
| --------------- | ------------------------------- |
| `bun run dev`   | Development server on port 3016 |
| `bun run build` | Production build                |
| `bun run start` | Serves the production build     |
| `sdxc run art`  | Writes the sheets of drawings   |

Tests run from the root: `vp test run --project dungeon-builder`.

## Documentation

- [The proposal](../../docs/proposals/dungeon-builder.md) has the design of the whole game.
- [ADR-001](../../docs/adr/dungeon-builder/ADR-001-figures-built-from-volumes.md) records how the art is made.
