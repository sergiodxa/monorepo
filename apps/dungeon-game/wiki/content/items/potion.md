---
title: Potion
aliases:
  - Potions
icon: /images/items/potion.png
infobox:
  images:
    - src: /images/items/potion.png
  groups:
    - rows:
        - label: Treats
          value: 1 wound
        - label: Takes
          value: "{{fight.POTION.time}} s"
        - label: You can carry
          value: "{{fight.BELT.potions}}"
        - label: First price
          value: "{{fight.ITEM_PRICES.potion}} coins"
---

A potion, the round red one, treats one [[Wounds|wound]] in the middle of a trip. It lives on your [[Belt]] and takes no room in the bag.

## Drinking one

- It takes {{fight.POTION.time}} seconds. You can only walk slowly while you drink.
- If something hits you, or you roll, you stop drinking. The potion is not spent.
- Without a wound there is nothing to treat, so you cannot waste one by mistake.

Break the line of sight first: a pillar or a room you already cleared gives you the time you need.

## How many you carry

Up to {{fight.BELT.potions}}, in the places of the [[Belt]] that every potion shares. The [[Skills|skill]] **{{name growth.names.spare-loop.name}}** adds a place, and **{{name growth.names.quick-sip.name}}** lets you drink faster.

## Where to get them

- [[The Guild]] gives you {{fight.BELT.start}} when you register.
- [[Nina's shop|Nina]] sells them. The price starts at {{fight.ITEM_PRICES.potion}} coins and follows the deepest floor you have reached: see [[Prices by floor]].
- The merchants of the [[Safe places|safe zones]] sell them {{gain fight.PRICES_BELOW}} dearer.
- If you have none and cannot pay for one, the altar at the back of [[The church]] has {{fight.ALMS}} for you.

For your other two bars there are the [[Mana potion]] and the [[Stamina potion]], which take places from these.

The price only changes overnight, so fill your belt before you go for a new record.
