# ADR-001: Packs of Data over an Engine of Extensions

## Status

**Accepted** - 2026-12-27

## Background

The goal is to make new real-time strategy games by changing units, factions and drawings, on one engine.
Some games will also need mechanics the others lack, and later people should be able to play each other
from browser to browser.

## Context

A game that is only data cannot bring a mechanic the engine never heard of. An engine changed for each
game stops being one engine. Playing over a network without a server is simplest when each side
simulates the whole match and only commands travel, which needs every copy to reach the same state.

Two games were written to find what the engine lacked: a medieval one and a futuristic one, with three
factions each.

## Decision

- **A game is a pack of data**, checked in full before a match starts. It can be written as JSON.
- **A mechanic is an extension** in TypeScript: a capability packs give to entities, with its schema,
  state, orders, commands, systems and hooks. The core mechanics are extensions too, so an optional one
  can do whatever they do. A pack names the optional ones it uses.
- **Factions and technologies are effects** on capabilities, chosen by id or tag and by path.
- **A match is deterministic**: whole numbers for places and times, a generator with a seed, and commands
  as the only input. `hash()` tells whether two copies agree, and `snapshot()` and `restore()` move one.
- **Drawings are data as well**: simple solids, figures and walkers that the page paints into sprites.

## What the two games asked for

- Effects had to reach capabilities an entity does not have yet, as a bonus against a new class.
- Shots needed looks of their own (`shots`), and damage classes needed names to show (`terms`).
- A faction can change the look of an entity, so looks are checked for each faction.
- Lists of what a building makes were not checked, so a capability now says which ids it `names`.
- Air units needed movement and attacks to know about layers.
- The plan of the computer had to be data, since each game has other buildings and stages.

## Consequences

### Positive

- A new game with known mechanics needs no change to the engine.
- A match over a network can send commands alone.

### Negative

- Everything in the engine has to avoid fractions that could differ, the clock and the order of the page.
- A pack with a mechanic of its own needs its extension in the app; a JSON file cannot bring code.

### Neutral

- Saving a match is copying its snapshot, though no screen offers it yet.
