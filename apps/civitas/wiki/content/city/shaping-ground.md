---
title: Shaping the ground
aliases: [Earthworks]
---

You can level a hill, raise low land or win land from the water. Go to **Land › {{name toolbar.grade}}**, drag an area and choose what to do:

- **{{name shape.level}}:** the whole area goes to the height you choose.
- **{{name shape.raise}}** and **{{name shape.lower}}:** one step of {{world.DEFAULT_CONFIG.elevationStep}} m up or down.
- **{{name shape.flatten}}:** the area goes to its average height.

The preview shows the earth dug and filled, and the price.

## What it costs

| Work                                 | Price                                                         |
| ------------------------------------ | ------------------------------------------------------------- |
| Moving earth within the area         | {{price world.DEFAULT_CONFIG.prices.earthworks}} per m³       |
| Bringing earth in, or taking it away | {{price earthwork.hauled}} per m³                             |
| Filling in water                     | {{price world.DEFAULT_CONFIG.prices.reclamation}} per m³      |
| Retaining wall                       | {{price ground-shaping.WALL_PRICE_PER_M2}} per m² of its face |

**{{name shape.flatten}}** digs about as much as it fills, so it is the cheapest way to get level ground.

## The edge

A **{{lower shape.edge.slope}}** runs down to the land around it and moves that land too. A **{{lower shape.edge.wall}}** leaves the neighbours alone and saves space, for a price.

## What it can't move

Streets, buildings and land outside the city stay as they are, so shape the ground before you build. You can't dig below the groundwater, or open a way in for the river.

Trees in the way are lost. Pipes and cables are laid again at your cost where the ground moves more than one step.

<notice kind="tip">

Filled land turns into soft ground, and [[Ground and slopes|tall buildings pay deep foundations]] on it. Cutting a hill down keeps its good soil.

</notice>
