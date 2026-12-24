# ADR-002: One File for Each Screen

## Status

**Accepted** - 2026-12-23

## Background

`game.tsx` held the loop of the game, its state and every screen in 1,397 lines. The design asks for
many more screens: the map, the inventory, spells, levels, the bank and others.

## Context

[ADR-001](./ADR-001-where-the-code-of-the-game-lives.md) left taking the loop out of the component as
separate work. Each new screen also had to add its own opening, closing and pausing to the same file.

## Decision

- `app/services/play/play.ts` runs the game. It joins one module for each job: the box and the canvas
  (`stage.ts`), the listeners, the settings, the notices, what goes over the game (`overlay.ts`) and
  the screens (`screens.ts`).
- A screen is an object of the type `Screen` in `resources/components/game/screens/`, beside the
  component that shows it. It says which button opens it, when it can open and what each choice does.
- `game.tsx` lists the screens and renders the page. Adding one is a new file and a line in `SCREENS`.
- The status is drawn on a canvas of its own, over the one of the game. `fit.ts` decides the size of
  each, and `hud-layout.ts` where the parts of the status go, for the drawing and for the fingers.

## Consequences

### Positive

- Pausing, going back, the focus and closing with the button that opened it work the same in every
  screen, with no code of its own.
- The status can be larger than the game on a phone.

### Negative

- A screen reads the whole `Play`, so its type names more than any one screen needs.

### Neutral

- The order of `SCREENS` is the order they cover each other: one that opens over another goes after it.
