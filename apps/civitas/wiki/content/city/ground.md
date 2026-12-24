---
title: Ground and slopes
aliases: [Soil]
---

The map has hills, low land and different soils. They decide where a building fits and what its foundations cost.

## Slopes

The ground rises in steps of {{world.DEFAULT_CONFIG.elevationStep}} m. A house, a shop or a school can stand across one step. Apartment buildings, offices and factories need flat ground. A road can climb {{world.DEFAULT_CONFIG.roadMaxClimb}} m every {{world.DEFAULT_CONFIG.tileSizeMeters}} m, so on a steeper hill it has to go around, or you have to [[Shaping the ground|shape the ground]] first.

Roads and buildings can't stand on water.

## Soil

The game doesn't draw the soil, but the height of the land tells you what it is.

{{table city.soils}}

High, dry land carries almost anything, and a house stands anywhere. The low land by the river is soft: taller buildings there need deep foundations, and the tallest can't be built.

## Deep foundations

What they add to the price of each building, by the soil under it:

{{table city.foundations}}

The weakest soil under a building is the one that counts, so a single soft tile makes the whole building pay.

<notice kind="tip">

Leave low land by the water for parks, houses and shops. It also [[Floods and other hazards|floods]] first.

</notice>
