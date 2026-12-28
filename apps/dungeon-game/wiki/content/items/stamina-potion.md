---
title: Stamina potion
aliases:
  - Stamina potions
icon: /images/items/stamina.png
infobox:
  images:
    - src: /images/items/stamina.png
  groups:
    - rows:
        - label: Fills
          value: "All your stamina"
        - label: Then
          value: "{{percent facts.tirelessSaves}} less cost for {{fight.STAMINA_POTION.lasts}} s"
        - label: Takes
          value: "{{fight.STAMINA_POTION.time}} s"
        - label: You can carry
          value: "Up to {{fight.BELT.potions}}"
        - label: First price
          value: "{{fight.ITEM_PRICES.stamina}} coins"
---

A stamina potion fills your [[Stamina]], and for {{fight.STAMINA_POTION.lasts}} seconds everything you do costs {{percent facts.tirelessSaves}} less of it: hits, rolls, running and blocks. It is the golden one, in a square bottle with a bolt.

## Drinking one

- It takes {{fight.STAMINA_POTION.time}} second. If something hits you, or you roll, you stop, and the potion is not spent.
- You can drink it with the bar full. Stamina comes back by itself anyway: what you are paying for is the {{fight.STAMINA_POTION.lasts}} seconds.
- While it lasts your bar is golden, over a line that gets shorter. It blinks when it is about to end.
- A second one starts the {{fight.STAMINA_POTION.lasts}} seconds again. It never saves more than one does.

Drink it just before a boss or a full room, not in the middle. It is worth the most to whoever wears heavy [[Armor|armor]], blocks a lot, or swings a [[Hammer]].

## How many you carry

Up to {{fight.BELT.potions}}, in the places of the [[Belt]] that every potion shares: each one you carry is one [[Potion|potion]] to heal less. The [[Skills|skill]] **{{name growth.names.quick-sip.name}}** lets you drink these faster too.

## Where to get them

[[Nina's shop|Nina]] sells them, from {{fight.ITEM_PRICES.stamina}} coins, and the merchants of the [[Safe places|safe zones]] do for {{gain fight.PRICES_BELOW}} more. The price follows the deepest floor you have reached: see [[Prices by floor]].
