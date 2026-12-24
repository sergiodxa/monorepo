---
title: The river
aliases: [River water]
---

A clean river gives the city cheap water, dearer land on its banks and a little approval. A dirty one takes all three away. What spoils it is sewage: yours, and that of the towns upstream.

{{table river-grades}}

The bank's value is that of land beside the water, and fades over {{river-quality.RIVERSIDE_METRES}} m. It comes on top of the price of a view of the water, which a foul river also takes away. From {{lower inspector.riverGrades.poor}} on, the people who live that close begin to fall ill, much more so those with no piped water, who drink from it. Living by the river moves the approval of whoever runs the sewers, from {{utilities.approval.clean}} points up in a city of clean banks to {{utilities.approval.foul}} points down in one of foul ones.

## How it gets dirty

The river runs through in stretches of {{river-quality.REACH_METRES}} m, each with its own water. An outfall dirties its own stretch and those downstream, less and less as the water moves on. The lower the river, the less there is to dilute it, so the worst months are the dry ones.

About {{percent river-quality.SETTLING_SHARE}} of what an outfall sends sinks to the bottom and comes back up for years. That is why the water improves within weeks when you start treating, but not all the way.

## Cleaning it

Do it in this order, because each step wastes money if the one before is missing:

1. **Stop dirtying it.** [[Sewage|Treat the sewage]], or move the [[Sewage outfall]] to the sea.
2. **Talk to the province.** Towns upstream treat {{percent river-basin.TREATED_AT_START}} of their sewage. In a river agreement the province builds works that treat {{percent river-basin.TREATED_BY_AGREEMENT}} of it if the city pays at least {{percent river-basin.CITY_SHARE_MINIMUM}}, over as many as {{commands.BASIN_MAX_YEARS}} years. It refuses while more than {{percent agreements.RAW_TOLERATED}} of your own sewage goes out untreated.
3. **Dredge.** It lifts {{percent river-quality.DREDGE_SHARE}} of what lies on the bottom, for {{money river-quality.DREDGE_COST_PER_REACH}} a stretch, up to {{utilities.dredge}} m at a time and in {{river-quality.DREDGE_DAYS}} days. Left alone, the bottom needs about {{utilities.bedYears}} years to lose half.
4. **Finish the banks.** A [[River aeration barge]] and a [[Bank wetland]] take out part of what is left, and the wetland is also a park.

## Rubbish on the banks

This is separate from the sewage. The waste of the neighbourhoods within {{river-quality.RIVERSIDE_METRES}} m ends up in the water in small amounts, and much faster when nobody collects it: {{percent river-rubbish.BACKLOG_WASHED_SHARE}} of what is waiting washes in each day. From {{river-rubbish.NOTICED_KG}} kg on a stretch people notice it, and at {{river-rubbish.STREWN_KG}} kg it takes from the land {{percent land-value.RUBBISH_WORTH}} of what a foul river does.

Keep [[Waste collection]] going beside the river, and place a [[Rubbish barrier]] for the rest.
