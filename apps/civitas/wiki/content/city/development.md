---
title: How the city grows
---

You don't build homes, shops or factories: developers do, on the land you zone, whenever someone needs them. Your part is to leave them lots they can build on.

## What makes them build

- **Homes** follow jobs. While there are open jobs and few empty homes, more homes start.
- **Shops** follow residents. More people means more spending.
- **Industry** follows the region, which buys what the city makes, and stops when there are no workers left to hire.

Each day developers start about {{percent developers.dailyShare}} of what is missing, so a shortage fills over days rather than at once.

## What a lot needs

- A street that reaches the region's highway.
- Spare electricity and water for the new building.
- Ground that is flat enough.
- Developers with money to build.

Developers prefer lots beside what is already built, so the city fills in before it spreads.

## When a zone stays empty

Open **{{name windows.city}}** and look at the zone. It counts the empty lots, those ready to build on, and what holds back the rest:

| It says                              | What to do                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| {{upper figures.blocks.no-road}}     | Join the street to the highway.                                                                              |
| {{upper figures.blocks.site}}        | [[Shaping the ground\|Level the ground]] or zone elsewhere.                                                  |
| {{upper figures.blocks.no-demand}}   | Nothing is wrong with the lot. More homes need jobs, more shops need residents, more industry needs workers. |
| {{upper figures.blocks.electricity}} | Add [[Electricity\|power]].                                                                                  |
| {{upper figures.blocks.water}}       | Add [[Drinking water\|water]].                                                                               |
| {{upper figures.blocks.funds}}       | Wait: developers recover as they collect [[Rents\|rents]].                                                   |

## How far the region pulls

In a normal game the region offers a fixed number of jobs and buys a fixed amount of industrial goods. After that the city grows on its own shops, offices and services. The setting **{{name settings.growthPace}}** lets the region's demand grow with the city instead, and gives developers credit.
