---
title: Armor
aliases:
  - Headband
  - Boots
  - Heavy armor
icon: /images/items/armor.png
---

Armor stops any hit whose power is not above what it can take. A hit it stops does not wound you, though it still makes you stagger. A stronger one goes straight through.

## The three pieces

| Piece                      | Share of its material's protection |
| -------------------------- | ---------------------------------- |
| {{upper items.kinds.body}} | {{percent fight.ARMOR_SHARE.body}} |
| {{upper items.kinds.head}} | {{percent fight.ARMOR_SHARE.head}} |
| {{upper items.kinds.feet}} | {{percent fight.ARMOR_SHARE.feet}} |

What they stop adds up. [[Materials]] says how much each material gives.

## Condition matters

Armor at half its condition stops half as much. That is why the same enemy that could not touch you in the morning wounds you in the afternoon: see [[Wear and repairs]].

## Light or heavy

Iron and steel are heavy. One heavy piece changes nothing, but with {{fight.HEAVY_FROM}} or more you:

- move {{loss fight.WEIGHT.speed}} slower,
- spend {{gain fight.WEIGHT.cost}} more [[Stamina]] on everything,
- roll {{loss fight.WEIGHT.roll}} less far,
- and are heard from much further away.

Leather and orichalcum are light. The usual trick is a heavy piece on the body, which is where the protection is, and light ones on the head and the feet.

You can only change armor while no enemy is awake.
