---
title: Drinking water
aliases: [Water]
---

A new town drinks from the region: {{world.DEFAULT_CONFIG.connections.waterImport}} m³ a day come in where the highway does, at {{price world.DEFAULT_CONFIG.prices.waterImport}} for each m³. When it needs more, the city builds sources of its own. [[Where water comes from]] helps you choose them.

## Getting it to the buildings

A building has water when a main runs along its edge. Every new street lays one, unless you decide otherwise in [[Utilities along streets]], so what usually needs attention is joining a new source to the mains the city already has. The game offers that connection when you place a pump or a plant out of reach.

A main that is full leaves short only the buildings beyond it. Change it for a larger one, or give the water a second way in.

{{table water-lines}}

A pump gives water in proportion to the power it receives. When water falls right after a blackout, fix the [[Electricity|power]] first.

## When there is too little

Everyone on the same mains goes short by the same share. Then, day after day:

- Workplaces close jobs, starting with those that use the most water for each one. It takes them up to {{utilities.rationing.closing}} days to close altogether and {{utilities.rationing.reopening}} to reopen once the water is back, so a short scare costs few jobs.
- Developers start no building the city could not supply. They count on what your sources give in a dry month, and not on what they gave in the last wet one. This is a common reason for [[When nothing grows|empty lots]].
- Residents judge their government by it, and those beside a dirty river drink from it and fall ill.

## How much a city needs

Above {{climate.WATER_DEMAND_BASE_TEMPERATURE}} °C each resident uses {{utilities.heatLitres}} litres more a day for every degree, so the hardest month is a hot one with little rain. Leave room for it. A [[Water storage tank]] covers a few bad hours, and nothing longer.

What the city charges for each m³ is set in [[Utility tariffs]].
