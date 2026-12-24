---
title: Groundwater
aliases: [Aquifers]
---

Wells drink from a deep layer of water that lies under the whole city and fills slowly. It can supply a town forever and a city for a while. Open the "{{name toolbar.groundwater}}" view before you drill: it shows where the ground gives most.

## Where to put wells

- **On rich ground.** The same well gives between {{percent groundwater.MIN_GROUNDWATER_YIELD}} and all of its capacity depending on where it stands. Within {{groundwater.COAST_FULL_YIELD_METRES}} m of the sea the ground gives less and less.
- **Apart from each other.** Wells closer than {{groundwater.INFLUENCE_METRES}} m lower the water of one another.
- **Away from the sea.** Within {{groundwater.SALT_REACH_METRES}} m, wells that pump too hard draw salt water in. At worst it makes the water {{groundwater.SALT_TREATMENT}} times as expensive to treat.

## When the level falls

Wells keep giving the same while the water stands well above their pumps, but they lift it from deeper, so the first sign is a larger power bill. When it gets within {{hydrology.WELL_FULL_YIELD_DEPTH}} m of the pumps they start giving less. The advisors warn you before that.

Rain fills it back, through open ground only: what falls on roofs and streets runs off. If the level keeps falling, take water from the river, the estuary or an aqueduct as well, and let the wells rest. [[Where water comes from]] compares them.

## Nitrate

Cesspits and [[Open dump|open dumps]] let nitrate down into the water, and it reaches every well in the city. Treating it costs nothing extra up to {{groundwater.NITRATE_TREATMENT.0.0}} mg/L, {{gain groundwater.NITRATE_TREATMENT.1.1}} more at {{groundwater.NITRATE_TREATMENT.1.0}} and {{groundwater.NITRATE_TREATMENT.2.1}} times as much from {{groundwater.NITRATE_TREATMENT.2.0}}. [[Sewage|Sewers]] and a [[Sanitary landfill]] stop it at the source.

## Too close to the surface

Where the water is less than {{sanitation.SEPTIC_MIN_DEPTH}} m deep, cesspits stop working and the homes there need sewers from the start.
