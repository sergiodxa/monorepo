---
title: Combos
aliases:
  - Combo
---

Every hit you land makes the next one {{percent fight.COMBO.bonus}} stronger, up to {{fight.COMBO.limit}} hits in a row. From there each hit lands with twice its power for as long as you keep going.

## How to keep it

- Land another hit within {{fight.COMBO.window}} seconds.
- Rolling, or a [[Well-timed block]], gives you that time again.
- It does not matter which enemy you hit, so jump from one to the next.

## How you lose it

- An attack lands on you, even one your armor stops.
- You try something without enough [[Stamina]].
- Too much time goes by.

## The chain of a weapon

A weapon has its own chain of hits, and the last one is the strongest. With long and heavy swords, scepters, staffs and hammers you can see it coming: the weapon goes back before a wider blow. To follow with the next hit, press again within {{fight.CHAIN_WINDOW}} seconds. After the last one there is a short pause, which is when enemies answer: roll, stop one hit earlier, or link something to it.

With two weapons, one hand can start before the other ends, so a pair builds a combo faster than anything else.

## Linking after the last hit

When the last hit of a chain ends, your weapon flashes for {{fight.LINK.window}} seconds. Press the right button during the flash and you skip the pause:

| In your hands          | Press            | What comes out                                                   |
| ---------------------- | ---------------- | ---------------------------------------------------------------- |
| A one-handed weapon    | Its button       | Its charged attack, without holding                              |
| A [[Sling]]            | Its button       | A heavy stone, with no whirl                                     |
| A [[Chakram]]          | Its button       | A far throw, once you have caught the last one                   |
| Two one-handed weapons | Either button    | The charged attack of that hand                                  |
| A two-handed weapon    | The left button  | A heavy hit, with the weapon already raised                      |
| A [[Bow]]              | The left button  | A heavy arrow, already fully drawn                               |
| Anything               | A spell's button | The spell. A chant begins with {{percent fight.LINK.chant}} done |

- Wait for the flash. If you press anything to attack or cast between the start of the last hit and the flash, there is no flash.
- You have one try: the first button you press decides.
- It costs the usual [[Stamina]] or mana. Without enough, the link fails.
- A raised [[Shield]] stops a spell, so lower it first.
