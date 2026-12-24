---
title: The governments
aliases: [Governments]
---

You are the city. Above you there is a nation, beside you a province, and each of them collects its own taxes and decides its own matters.

{{table government.governments}}

A law applies to everyone who lives under the government that passed it. If the nation and the city decide on the same subject, the city's decision is the one that counts in the city.

## What the others do

The nation gives the city its first {{money world.DEFAULT_CONFIG.startingFunds}} and, each month, [[Money from the nation|a share of the income tax]]. Its own treasury has no bottom, so it never needs to change a tax.

The province governs the towns around you. It looks after its accounts like you do: after {{governance.DEFICIT_MONTHS}} months in a row spending more than it takes in, it raises its tax by {{government.points.rateStep}} points. It lowers it after {{governance.SURPLUS_MONTHS}} months of surplus, once it has more than {{governance.RESERVE_MONTHS}} months of spending saved. The Laws panel lists those decisions. The province is also who sells you land and water, as [[Agreements with the region]] explains.

## In other games

If the city [[Taxes|collects every tax]], as in {{name presets.relaxed.name}} and {{name presets.sandbox.name}}, the nation and the province collect none and share nothing. In {{name presets.sandbox.name}} you can act as any government, and none of them decides anything on its own.
