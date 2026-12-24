---
title: Land value
---

Some places are worth more than others: those from which many jobs can be reached, near a park, away from noise. Rents are higher there, developers pay more for the lease, and towers become possible.

The view **{{name toolbar.landValue}}** colors the city by it, for homes, shops or industry. Click a place to see what raises it and what lowers it.

## Jobs first

The base is how many jobs can be reached from there at rush hour. A new road raises it across a whole district, and [[Traffic|traffic jams]] lower it. A place from which no job can be reached has no price at all.

## What is nearby

{{table city.land-value}}

Each figure is the most that thing can do. It weakens with distance, and a second park beside the first adds less than the first did. Together they can at most double the value of a place, or take {{percent land-value.MAX_LOWER}} of it.

Mixed-use land counts half as homes and half as shops.

## Raising it

- Put parks, schools and clinics among the homes, not at the edge.
- Keep industry and waste sites downwind and a few blocks away.
- [[Waste collection|Collect the waste]] and keep [[Wear and breakdowns|the streets]] in repair. Both cost value at once.
- Don't build where it floods: a [[Floods and other hazards|flood]] is remembered for {{flood.FLOOD_HISTORY_YEARS}} years.
- Clean [[The river|the river]]. A dirty one takes away what its banks would gain.
