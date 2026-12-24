---
title: Floors
aliases:
  - Floor
  - Strata
  - Stratum
  - The dungeon
icon: /images/items/passage.png
---

The dungeon goes down floor by floor. Every {{world.DEPTHS.stratum}} floors make a stratum, with its own enemies, its own look and one rule that changes how you fight.

<cards pages={["places/caves", "places/forest", "places/ruins", "places/forge", "places/frozen"]} />

The order of the strata is different in every game. [[The Guild]] tells you which one comes next, so you can prepare.

## What you find on the way

| Floor                                    | What is there                 |
| ---------------------------------------- | ----------------------------- |
| Every {{fight.CAMP_EVERY}}               | A camp: see [[Safe places]]   |
| Every {{world.DEPTHS.safeEvery}}         | A safe zone                   |
| {{facts.bossFloor}} of each stratum      | A boss in front of the stairs |
| {{world.DEPTHS.stratum}} of each stratum | A city: see [[Cities]]        |
| {{world.DEPTHS.last}}                    | The last one on any map       |

## How a floor works

- The first has {{world.FLOOR.first}} rooms, and the deepest ones up to {{world.FLOOR.most}}.
- The rooms and the stairs are always in the same place. A room you clear stays empty until you go home. The next time you go down there are enemies again, and on another day they are different ones.
- Chests, and the [[Graves and the fallen|fallen]] you can search, have something again each new day.
- A strong enemy guards the way down. You cannot take the stairs or a passage while an enemy in the room has seen you, or with a crystal still lying beside them.
- Beside the last stairs there is a **passage** back to the entrance. Once you have used it, it works both ways for the rest of the game, so you only cross each floor on foot once.

The walls of a floor never move, and the [[Controls|map]] remembers every room you have walked, on this trip or on another. On the small map, an arrow up marks the stairs you came down by, and an arrow down the ones that go further.

## Going deeper

Each floor changes a little of everything:

- Enemies hit harder, by {{percent fight.DEPTH.power}} of what they do on the first floor, and resist more.
- More of them are strong ones, and [[Rooms and traps|traps]] hit harder too.
- The rule of the stratum is felt more. You barely notice it in the first one, and by the last floors it decides the fight.
- What you find is worth more: see [[Materials]] and [[Crystals]].

Your [[Levels|level]] says how far you may go: each one opens {{growth.FLOORS_PER_LEVEL}} floors, a whole stratum.

When a new floor feels too hard, the answer is almost always better [[Armor|armor]] or a new [[Levels|level]], not more potions.
