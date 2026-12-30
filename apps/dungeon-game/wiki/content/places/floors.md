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

A stratum also changes on the way down. Every {{world.DEPTHS.style}} floors it has another look, and some of those floors have monsters of their own and something in their rooms you will not find anywhere else. The rule, the boss and the city are the same for the whole stratum, and the page of each one says what changes. The color of the floor tells you which look you are in, even with little light. Each look has three grounds that take turns from room to room, with worn paths between the doors. They are only a drawing: they never change how you move. Each look also has a background sound of its own, very quiet under the music: drops in [[The caves]], embers in [[The forge of the deep]], wind in [[The frozen underworld]]. It fades during a fight, so you can hear the warnings.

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
- In the room of the last stairs there is a **passage**, the mouth of a cave in the far wall, back to the entrance. Once you have used it, it works both ways for the rest of the game, so you only cross each floor on foot once.
- With the passage open, walk only to the left to leave: from the stairs down to the passage, and from there to the stairs up, on one floor after another. Walk only to the right to go down. You do not have to walk up to the wall: passing in front of the mouth takes you in.

The walls of a floor never move, and the [[Controls|map]] remembers every room you have walked, on this trip or on another. On the small map, an arrow up marks the stairs you came down by, and an arrow down the ones that go further.

## When a floor feels different

When you reach a floor, a line after its name tells you if there is something out of the ordinary on it. It never says where.

| What it says                         | What there is                                |
| ------------------------------------ | -------------------------------------------- |
| Nobody makes a sound, as if waiting  | A king: see [[Kings of the dungeon]]         |
| The walls have fresh marks           | One of the [[Wanderers]]                     |
| The same smell comes from every side | An outbreak: see [[Outbreaks]]               |
| The air trembles without wind        | A sanctuary: see [[Lords of the elements]]   |
| Something scratches under the floor  | A horde in its hall: see [[Rooms and traps]] |
| An animal is breathing fast          | An animal to ride: see [[Riding]]            |

- You feel it once on each floor of a trip. If there is more than one thing, you feel the first of the table.
- It never tells you what you already know. If the board, a letter or an adventurer told you about it, there is no line.
- A sanctuary stops being felt once you have been in it, and a horde is only felt the first time you reach its floor.

## Clearing a floor

If you beat every enemy of a floor, in all of its rooms, the dungeon answers: everything shakes, and a [[enemies/guardian|powerful monster]] appears in another room. The [[Controls|map]] marks which one.

- Everything counts: champions, nests, [[Wanderers]], and any [[Graves and the fallen|body that got up]]. One that is still lying down does not.
- You choose whether to fight it. It is asleep, and it keeps away from the stairs down whenever it can.
- It stays until you beat it, you leave the dungeon or the day ends. If the day ends while you fight it, the fight goes on.
- Each floor answers once a day.
- Cities, the floors of the bosses and floor {{world.DEPTHS.last}} never answer.

An [[Outbreaks|outbreak]] and the jobs of [[The Guild]] end with the last enemy of the floor, whether you fight the guardian or not.

## Going deeper

Each floor changes a little of everything:

- Enemies hit harder, by {{percent fight.DEPTH.power}} of what they do on the first floor, and resist more.
- More of them are strong ones, and [[Rooms and traps|traps]] hit harder too.
- The rule of the stratum is felt more. You barely notice it in the first one, and by the last floors it decides the fight.
- What you find is worth more: see [[Materials]] and [[Crystals]].

Your [[Levels|level]] says how far you may go: each one opens {{growth.FLOORS_PER_LEVEL}} floors, a whole stratum.

When a new floor feels too hard, the answer is almost always better [[Armor|armor]] or a new [[Levels|level]], not more potions.
