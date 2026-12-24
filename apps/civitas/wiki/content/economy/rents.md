---
title: Rents
---

The rent of a home depends on its size, on where it stands and on how many homes stand empty in the city.

## Size and place

Where the land adds nothing, a square metre asks {{money world.DEFAULT_CONFIG.prices.rentPerSquareMeter}} a month. A [[Detached house]] then rents for {{money society.rents.house}}, a flat in any [[Apartment block]] or tower for {{money society.rents.apartments}} and one over a shop for {{money society.rents.mixedUse}}.

Jobs within reach raise that, and so do parks, schools and clean water nearby. Noise, smoke and dirt lower it. [[Land value]] lists everything that counts.

## How many stand empty

Rents stay still while about {{percent social-classes.HEALTHY_VACANCY}} of homes are empty.

- **With fewer**, they rise: up to {{percent social-classes.HOUSING_PRESSURE.full.scarcity}} more when there are none left.
- **With more**, they fall: up to {{percent social-classes.HOUSING_PRESSURE.full.slack}} less when {{percent social-classes.SLACK_VACANCY}} are empty.

They move slowly, at most {{percent social-classes.SCARCITY_RISE_PER_MONTH}} up in a month and {{percent social-classes.SCARCITY_FALL_PER_MONTH}} back down. They also stop rising above their usual level after a month in which your households spent more than they earned.

The City window says where they stand and why, under Rents.

In a relaxed game they rise by {{percent social-classes.HOUSING_PRESSURE.soft.scarcity}} and fall by {{percent social-classes.HOUSING_PRESSURE.soft.slack}} at most. In a sandbox none of this moves them.

## Who receives them

Rent goes to the companies that built the homes, and pays for the next ones. It is not money for the city, except through [[Taxes]]. High rents make developers build, and they also drive out families who [[Housing|cannot pay]].

To bring rents down, zone land for homes until some stand empty.
