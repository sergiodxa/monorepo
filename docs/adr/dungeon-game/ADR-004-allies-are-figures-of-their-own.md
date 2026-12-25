# ADR-004: Allies Are Figures of Their Own

## Status

**Accepted** - 2026-12-25

## Background

Four spells call somebody who fights beside the character. The engine had one hero, a list of foes in
each room, and spells that end on their own.

## Context

An ally moves and strikes like a foe, but it follows the character from room to room, is hit by foes and
never by the character, and what it beats is the character's. As a foe with a side, every rule about
foes (clearing a room, missions, noise, the guardian) would have to ask whose side each one is on. As a
part of a spell, it would end with the spell.

## Decision

- `game.allies` holds the allies and `app/services/game/allies/` their rules. They belong to the game
  and not to a room, so a door or a stair moves the list and a trip saves it.
- A foe goes for a `Quarry`, the hero or an ally. `chooseQuarry` decides it and `quarryOf` answers it,
  and every attack reads it there. A foe that attacks reads `quarryOf`, never `game.hero`.
- A foe's blow lands on an ally through `strikeAlly`, and one that covers part of the floor reaches every
  ally there through `sweepAllies`.
- An ally's hit on a foe goes through `hurt()` as `harm: "ally"` with the spell that called it. The
  character earns what it beats, the spell takes the practice, and a trophy still asks for their own blow.
- An ally's life is a share from 0 to 1. Its size in power comes from the spell and the magic at each
  hit, so a level gained or a skull taken in hand counts at once.

- An ally wears down while the character strikes nobody. Simulated players who only called got more than
  twice as deep as those who fought, since nobody ever reached them. Lower numbers alone did not change that
  without making the allies useless beside somebody who fights, so the rule asks for a blow or a spell now
  and then.

## Consequences

### Positive

- The rules about rooms and missions stay as they were: `room.foes` still means foes.
- A new kind of ally is a line in `ALLIES`, its spell and its drawings.

### Negative

- A new attack of a foe has to use the quarry, or it will ignore the allies.

### Neutral

- Allies skip ailments and the traps of the dungeon.
