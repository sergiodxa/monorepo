---
title: Electricity
aliases: [Power]
---

A new town gets its power from the region: {{world.DEFAULT_CONFIG.connections.electricityImport}} kW come in where the highway does, at {{price world.DEFAULT_CONFIG.prices.electricityImport}} a kWh. When it asks for more, sign a [[Grid contract S]], which needs no fuel and hardly any workers.

## What each kWh costs

The city always uses its cheapest source first and the next one only when that is not enough. These are the prices of the energy itself at the starting price of oil, without what the plant costs to build and keep.

{{table power-prices}}

So a plant only saves money while it takes the place of something dearer. Compare the difference on each kWh with the upkeep: a contract or a plant far larger than the city charges you for power nobody uses. What the city charges for its power is set in [[Utility tariffs]].

## Getting it to the buildings

A building has power when a line runs along its edge, and every new street lays one unless you decide otherwise in [[Utilities along streets]]. A plant with no line to the city supplies nobody, and the game offers to connect it.

{{table power-lines}}

A full line leaves short only the buildings beyond it, however much power there is behind. A large plant feeds every line along its edges, so give it several, or a transmission line. Transmission lines also cross water.

## When there is too little

Every building on the same lines goes short by the same share, and works only that much. Water pumps and treatment plants slow down with the rest, so a power shortage soon becomes a water shortage. Health buildings have generators for {{reliability.BACKUP_HOURS}} hours each month. Developers start nothing the city could not power.

Demand grows in the months above {{climate.COOLING_BASE_TEMPERATURE}} °C, when everyone turns on the air conditioning, and later with electric cars, which charge at home.

Plants also break down, more often as they wear, and stop for days. [[Wear and breakdowns]] explains it. Two medium plants are safer than a large one.

<page-list category="Power plants" columns={["cost", "upkeep", "electricityProduction", "jobs"]} />
