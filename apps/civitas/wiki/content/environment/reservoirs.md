---
title: Reservoirs
aliases: [Reservoir]
---

A reservoir keeps the water of the wet months for the dry ones, when the [[Water pump|pumps on the river]] want more than they may take. It is worth building once those pumps run short every dry season and the city has no better source within reach.

## Choosing the land

You mark an area on the map and the game tells you what it would hold, what it would give each day, what it costs and everything it would drown. Try a few before you decide:

- It fills up to {{reservoirs.RESERVOIR_DEPTH}} m above its lowest point, so a valley with high edges holds far more than flat land.
- It has to stand within {{utilities.reservoir.reach}} km of the river. Away from the bank it needs a main to fill it, which is part of the price.
- It must hold at least {{reservoirs.RESERVOIR_MIN_STORAGE}} m³ and cover at most {{utilities.reservoir.hectares}} hectares.
- Each m³ of room costs {{money reservoirs.RESERVOIR_COST_PER_CUBIC_METRE}}.

Buildings, streets and lines inside are lost, and if there are homes you have to confirm it. Look for the valley before the city grows over it.

## Through the year

It starts out empty. In months when the river gives more than the pumps take, it stores what they leave, plus {{percent reservoirs.FLOOD_CAPTURE_SHARE}} of the river's flow. When the pumps run short it gives that back, spread out so that a full one lasts {{reservoirs.DRY_SEASON_DAYS}} days.

Developers count on that daily amount from the day it opens, so it also makes room for new buildings. All of it reaches the city through the river pumps, so you need more of them than the river alone could feed.
