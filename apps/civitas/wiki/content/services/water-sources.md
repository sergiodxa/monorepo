---
title: Where water comes from
aliases: [Water sources]
---

Start with a [[Water pump]] if there is a bank nearby and with a [[Well]] if there is none. Look for something larger before the river or the ground reaches its limit, because the large works take years to build.

| The city                                      | What suits it                      |
| --------------------------------------------- | ---------------------------------- |
| A new town with a bank nearby                 | [[Water pump]]                     |
| A new town far from the water                 | [[Well]] near the homes            |
| A growing one, on good ground                 | [[Well field]]                     |
| One whose river pumps run short in dry months | [[River reservoir]]                |
| A growing one by the estuary                  | [[Estuary water plant, small]]     |
| A metropolis by the estuary                   | [[Estuary waterworks, first half]] |
| A large one far from the estuary              | [[Aqueduct reception station]]     |

## The river has a limit

The city may take {{percent hydrology.BUENOS_AIRES_RIVER.abstractionShare}} of what flows by, and the flow follows the rain of the month before. All the pumps on the river share that amount, so another pump helps only while there is water left to take. In a dry month it comes to about {{utilities.dryRiver}} m³ a day, and that is the figure developers trust.

The estuary has no such limit. Neither do wells in a dry month, though they have [[Groundwater|limits of their own]].

## Dirty water costs more

A pump on the river pays more to make its water drinkable the dirtier it is, up to {{river-quality.TREATMENT_COST.3.1}} times its running cost. The table in [[The river]] says how much at each grade. Wells pay for nitrate and salt in the same way.

Put the pumps upstream and the [[Sewage outfall]] downstream. The game warns you when it is the other way round.

## Water from the province

An [[Aqueduct reception station]] brings nothing without a bulk water agreement. You choose {{regional-water.BULK_WATER_CAPACITIES.0}} or {{regional-water.BULK_WATER_CAPACITIES.1}} m³ a day, for up to {{regional-water.BULK_WATER_MAX_YEARS}} years, and pay {{price regional-water.BULK_WATER_PRICE}} for each m³ it delivers. When the region gets less rain than usual it sends less, down to {{percent regional-water.BULK_WATER_DROUGHT_CUT}} below the agreed amount in a drought. Several stations share one agreement.

## Which water the city uses first

Its own sources come first, then the aqueduct, then the region's own line, and the tanks last. So the water you pay for by the m³ is only what your own works leave short.

<page-list category="Water and sewage works" columns={["cost", "upkeep", "days", "waterProduction"]} />
