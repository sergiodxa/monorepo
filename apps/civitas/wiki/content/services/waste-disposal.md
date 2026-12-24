---
title: Where waste ends up
aliases: [Waste disposal]
---

Bury it. For nearly every city the answer is a [[Sanitary landfill]] far from homes, and the plants that sort and burn waste only make it last longer.

| Building                        | What it costs you                                                                                                                           | What you get                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [[Open dump]]                   | Nothing for each tonne, and the value and health of everything around                                                                       | A site today, for a small town                                                                               |
| [[Sanitary landfill]]           | {{money catalog.BUILDING_TYPES.landfill.capabilities.wastePerTonne}} a tonne                                                                | Room for years                                                                                               |
| [[Sorting and recycling plant]] | {{money catalog.BUILDING_TYPES.recyclingPlant.capabilities.wastePerTonne}} a tonne, less {{money utilities.sortedTonne}} from what it sells | {{percent catalog.BUILDING_TYPES.recyclingPlant.capabilities.wasteDiverted}} less to bury, and some approval |
| [[Waste-to-energy incinerator]] | {{money catalog.BUILDING_TYPES.incinerator.capabilities.wastePerTonne}} a tonne, and smoke                                                  | Power, and {{loss waste.ASH_SHARE}} less to bury                                                             |

## Where the trucks go

A truck unloads at the nearest sorting plant with room, then at the nearest incinerator, and only then at a landfill or dump. So once you build a plant, waste goes through it even though burying would be cheaper.

What a plant rejects, and the {{percent waste.ASH_SHARE}} of ash an incinerator leaves, goes on to the site nearest to it. Without a site with room, neither takes anything, and the trucks have nowhere to go.

## Before it fills up

A full site takes nothing from that day on, and its neighbours keep {{percent land-value.CLOSED_SITE_STRENGTH}} of the nuisance. The waste window says how many years are left at today's rate. A landfill takes {{catalog.BUILDING_TYPES.landfill.constructionDays}} days to build, and finding land far from homes takes longer, so start with a year to spare.

<page-list category="Waste buildings" columns={["cost", "upkeep", "wasteFill", "wasteSorting", "wasteBurning"]} />
