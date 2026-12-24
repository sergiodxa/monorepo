---
title: Sewage
aliases: [Sewers, Sanitation]
---

Houses start out with cesspits, and for a town of houses with yards those are enough. Sewers become necessary when homes get dense, and treatment when what the sewers carry starts to spoil the [[The river|river]].

## Cesspits

A cesspit takes what the soil of its lot can absorb. The more people on the lot, or the wetter the clay under it, the sooner it overflows. Where [[Groundwater]] is less than {{sanitation.SEPTIC_MIN_DEPTH}} m deep it absorbs nothing at all.

An overflow makes the people who live with it ill, and lowers the land around it by up to {{percent utilities.nuisance.overflow}}, within {{land-value.LAND_VALUE_EFFECTS.overflow.reach}} m. Even a cesspit that works well puts nitrate in the water of the city's wells.

## When you need sewers

Under the realistic rules, a hectare may reach {{sewerage.DENSE_RESIDENTS_PER_HECTARE}} residents on cesspits. New homes that would pass that number wait until a sewer reaches them. If a dense zone stays empty, this may be why: the game shows how many lots are waiting and where.

## Building the network

1. Place a [[Sewage outfall]] low down and, on the river, downstream of your water pumps. If the shore belongs to the province, it grants you leave when you build.
2. From then on every new street lays its sewer, for {{money utility-networks.NETWORKS.2.designs.0.costPerMeter}} a metre.
3. For the streets you already had, choose "{{name sewers.lay}}" in the "{{name toolbar.sewerage}}" view, for one neighbourhood or the whole city. It includes the run that joins them to the outfall.
4. If any homes stay below the outfall, add a [[Sewage lift station]]. Until then their sewage comes back up.

## Treating it

An outfall alone returns everything to the water as it came. A treatment plant can stand anywhere on the sewers, and the game offers you the best sites with what each would cost over ten years, land included.

About {{percent sewerage.WASTEWATER_RETURN}} of the water a city uses comes back as sewage, so size the plant by the water you supply. When it is too small, what does not fit goes out untreated, and the rest is still cleaned.

- For a small town with space to spare: [[Sewage lagoons]].
- For a city that drains to the river: the three sizes of treatment plant, [[Sewage treatment plant, small|small]], [[Sewage treatment plant|medium]] and [[Sewage treatment plant, large|large]].
- For a metropolis on the estuary: the [[Pretreatment works and estuary outfall]].

An outfall on the sea leaves the river as it is.

<page-list category="Water and sewage works" columns={["cost", "upkeep", "days", "wastewaterTreatment", "organic"]} />
