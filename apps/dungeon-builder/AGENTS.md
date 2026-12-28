# AGENTS.md — dungeon-builder

Instructions for working in this app. The root `AGENTS.md` still applies.

## What this app is

The prototype of the game designed in `docs/proposals/dungeon-builder.md` at the repository root. Read that
document before adding a mechanic: **Agreed** sections are decisions, **Proposed** ones may change by playing.

## How it fits together

- `app/services/game/` is the simulation. `types.ts` is the contract every other part reads.
- `app/services/play/` plays it in a browser: the clock, the camera, the pointer and the drawing of a frame.
- `resources/art/` holds every drawing, written as code: figures are volumes in `figures/`, and `sdxc run art`
  turns everything into the sheets of `atlas/`. The rest of the game asks for pictures through `types.ts`.
- `resources/components/game/` holds only components; `game.tsx` is the island.

## Rules

- MUST keep the simulation free of the DOM, the clock and `Math.random`, so the same seed and orders always
  play the same dungeon.
- MUST add a rule with a test that plays it through `step()`, and put its numbers in `balance.ts` with their unit.
- MUST write every text in both `resources/locales/en.ts` and `resources/locales/es.ts`; Spanish is Rioplatense.
- MUST run `sdxc run art` after changing a drawing, and look at the result; a test fails when the sheets are old.
