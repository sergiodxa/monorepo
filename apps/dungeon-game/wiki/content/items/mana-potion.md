---
title: Mana potion
aliases:
  - Mana potions
icon: /images/items/mana.png
infobox:
  images:
    - src: /images/items/mana.png
  groups:
    - rows:
        - label: Gives back
          value: "{{percent fight.MANA_POTION.share}} of your mana"
        - label: Takes
          value: "{{fight.MANA_POTION.time}} s"
        - label: You can carry
          value: "Up to {{fight.BELT.potions}}"
        - label: First price
          value: "{{fight.ITEM_PRICES.mana}} coins"
---

A mana potion gives back half of your full mana, for whoever wins fights with [[Casting spells|spells]]. It is the blue one, in a flask that widens at the foot.

## Drinking one

- It takes {{fight.MANA_POTION.time}} second, less than the one that heals. The mana arrives at the end.
- If something hits you, or you roll, you stop drinking. The potion is not spent.
- With your mana full you cannot start, so none goes to waste. Drink it when half of the bar is gone.
- It does not shorten the wait of a spell: with everything still cooling down, more mana does not help yet.

## How many you carry

Up to {{fight.BELT.potions}}, in the places of the [[Belt]] that every potion shares: each one you carry is one [[Potion|potion]] to heal less. The [[Skills|skill]] **{{name growth.names.quick-sip.name}}** lets you drink these faster too.

## Where to get them

[[Nina's shop|Nina]] sells them, from {{fight.ITEM_PRICES.mana}} coins, and the merchants of the [[Safe places|safe zones]] do for {{gain fight.PRICES_BELOW}} more. The price follows the deepest floor you have reached: see [[Prices by floor]].
