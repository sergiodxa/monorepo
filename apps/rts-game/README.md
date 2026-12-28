# RTS Game

A prototype of a real-time strategy engine, with two games made on it as packs of data.

It has no production URL yet: it runs locally at `/game`.

## Development

1. Run `bun install` at the root of the repository.
2. Run `bun run dev` here to start it at http://localhost:3015/game.

## Features

- One engine and two games: **Age of Banners** (medieval: four resources, four ages, monks, castles,
  walls and gates, ships, trade, gunpowder and a wonder) and
  **Red Frontier** (futuristic: energy, shields, aircraft), with three factions each.
- Maps with a lake or a sea around, and a way to play where each side protects its king.
- Matches against one to three computers, or between computers to watch.
- A pack can be downloaded as JSON from the start screen, changed, and loaded again. What is wrong with it
  is listed by its place in the file.
- In English and Spanish, by the language of the browser.

## How a game is made

A pack is JSON (`PackSource` in `app/services/engine/pack.ts`) with these parts:

| Field                               | What it says                                                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `extensions`                        | The optional mechanics it uses: `shield`, `power`, `heal`, `convert`, `exchange`, `wonder`, `carry`, `trade`, `deploy`, `leader` |
| `resources`, `terrains`, `map`      | What is gathered, the ground, and how a map is laid from a seed                                                                  |
| `entities`                          | Units, buildings and deposits; each field of one is a capability                                                                 |
| `technologies`, `factions`          | What they cost and which effects they have on entities                                                                           |
| `looks`, `shots`, `colors`, `terms` | How everything is drawn, the colors of the page and the names of things                                                          |
| `maps`, `modes`                     | What a player chooses from: changes to `map`, and what each side starts with besides `start`                                     |
| `start`, `computer`                 | What each side starts with, and the plan the computer follows                                                                    |

A unit is what its capabilities say, so this is a knight:

```ts
knight: {
	name: { en: "Knight", es: "Caballero" },
	look: "knight",
	tags: ["organic", "cavalry", "soldier"],
	cost: { food: 60, gold: 75 },
	time: 18,
	requires: ["castle-age"],
	health: { max: 105, armor: { melee: 2, pierce: 2 } },
	move: { speed: 1.65, radius: 0.36 },
	sight: 6,
	population: { uses: 1 },
	attack: { damage: { melee: 11 }, every: 1.7 },
},
```

Effects change capabilities by path, for a faction or a technology:
`{ on: "#cavalry", path: "health.max", multiply: 1.2 }`.

What stands on the ground says how in `structure`. A wall is a tile that `joins` others, and its look has
fifteen more after it, `wall-1` to `wall-15`: the number adds 1, 2, 4 and 8 for a piece beside it along +x,
+y, -x and -y. A gate is no square, so its look comes as `gate-x` and `gate-y`, each with an `-open` one:

```ts
wall: { structure: { size: 1, joins: "wall", replaces: ["palisade"] } },
gate: { structure: { size: 3, depth: 1, isGate: true, joins: "wall", replaces: ["wall"] } },
dock: { structure: { size: 3, shore: "water" } },
```

`buildPages` groups what workers build, a page of the panel for each.

A ship is a unit with `move: { layer: "water" }`. `carry` takes units aboard, `trade` goes between posts, and
`deploy` is taken apart to move, so its look has a `-packed` one beside it. An attack with a `burst` is the
only one its unit makes. A technology turns units into others with `upgrades`, those being trained included:

```ts
champions: { requires: ["imperial-age"], upgrades: { swordsman: "champion" } },
```

A large lake or sea goes in the `bodies` of a map, and what lies on it says so:
`{ type: "fish", count: 3, groups: 8, on: "water" }`.

A mechanic no capability covers is an `Extension` in `app/services/engine/extensions/`: a schema for its
capability, the state it keeps, and the orders, commands, systems and hooks it brings. `shield.ts` is the
shortest complete example.

## Routes

| Route   | Purpose  |
| ------- | -------- |
| `/game` | The game |

## Not there yet

Sound, touch, computers that build walls or carry troops over water, saved matches, and playing against
other people. The futuristic game still has placeholder drawings.

## Scripts

| Script          | Purpose                         |
| --------------- | ------------------------------- |
| `bun run dev`   | Development server on port 3015 |
| `bun run build` | Production build                |
| `bun run start` | Serves the production build     |

Tests run from the root: `vp test run --project rts-game`.

## Documentation

[ADR-001](../../docs/adr/rts-game/ADR-001-packs-of-data-over-an-engine-of-extensions.md) records how the
engine is built and why.
