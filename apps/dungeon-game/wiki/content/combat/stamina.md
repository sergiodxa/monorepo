---
title: Stamina
---

Everything you do in a fight spends stamina: hitting, rolling, running and blocking. Whoever runs out first usually loses, and that goes for your enemies too.

A new character has {{fight.STAMINA.full}} points. They start coming back {{fight.STAMINA.delay}} seconds after the last effort, at {{fight.STAMINA.perSecond}} points a second, and much more slowly while your guard is up.

## What it costs

| Action                         | Stamina                      |
| ------------------------------ | ---------------------------- |
| Roll                           | {{fight.STAMINA_COST.dodge}} |
| Run, each second               | {{fight.STAMINA_COST.run}}   |
| Hit with a [[Long sword]]      | {{fight.STAMINA_COST.swing}} |
| Its charged attack             | {{fight.STAMINA_COST.spin}}  |
| Block, for each point of power | {{fight.BLOCK_COST}}         |

Every weapon has its own cost: see [[Choosing a weapon]]. A [[Well-timed block]] costs nothing.

Running is free where nobody fights: in the [[The town|town]], inside its buildings, and in the cities and the safe zones of the dungeon.

## When it runs out

- You cannot hit or roll, and your [[Combos|combo]] is lost.
- A block you cannot pay for breaks your guard: you take the hit and lose control for {{facts.brokenGuard}} seconds.

## How to have more

- Strength makes the bar larger. Endurance makes everything cheaper and brings stamina back faster. See [[Attributes]].
- Wear light armor. Two heavy pieces make every action cost {{gain fight.WEIGHT.cost}} more.
- Call a [[Light Elemental]]: stamina comes back faster near it.
- Drink a [[Stamina potion]]: it fills the bar, and everything costs {{percent facts.tirelessSaves}} less for {{fight.STAMINA_POTION.lasts}} seconds.
- Keep enough for one roll. It is the best habit you can have.
- [[Poison]] drains it, the cold of [[The frozen underworld]] slows its return, and the heat of [[The forge of the deep]] makes heavy armor cost more.
