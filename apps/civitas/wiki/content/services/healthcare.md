---
title: Health care
aliases: [Health, Healthcare]
---

People fall ill, have accidents and have children, and each needs a different building. Start with a [[Health post]]: everyday care is most of what a town needs, and nobody else will give it for you.

## How many buildings you need

Each building is enough for about this many residents, in a young city with all its staff:

{{table places.care}}

An older city needs more of everything, because people need more care as they age.

## Staff

{{percent places.CLINICAL_SHARE}} of the posts are for nurses and physicians, and all the health buildings share those the city has. A new building without new staff spreads the same people thinner.

Missing staff come from other towns as teachers do: {{percent places.recruited}} of the gap each month, for {{percent recruitment.REGIONAL_PREMIUM}} of a wage more. A building with few patients sends part of its staff home, but it keeps at least {{percent care-kinds.MIN_STAFFING_SHARE}} of them, so an empty hospital is still expensive.

Train your own: nurses at the [[Higher institute]], physicians at a [[Faculty of medicine]].

## Distance

People travel up to {{places.CLINIC_TRAVEL_MINUTES}} minutes by street. Past that, a building with room to spare is of no use to them.

## Care in other towns

What your city does not offer, except everyday care, other towns of the province give. They have room for what {{places.REFERRAL_RESIDENTS}} residents need: a town smaller than that can send everyone, and a city twice the size only half.

People count care far away as {{percent care-kinds.REFERRAL_ACCESS}} of care at home when they judge the city. So a small town can live without a hospital, and has to have one of its own by the time it reaches that size. [[Building a hospital]] says in what order.

## When care is missing

- {{percent places.UNTREATED_URGENT_FATALITY}} of the urgent cases nobody treats die. When another town treats them, the risk falls to {{percent places.REFERRAL_FATALITY}} of that.
- Workers who are not treated miss days, and their families earn less.
- Families hear about it, and fewer come: see [[Why people come and go]].

## What makes people ill

Dirty air and noise add up to {{percent exposure-care.MAX_EXPOSURE_BURDEN}} to the emergencies and the days in bed, and it builds up over some {{exposure-care.BURDEN_MONTHS}} months. Overflowing cesspits, a foul river and uncollected waste add more. Moving a factory away from homes, or getting trucks out of a street, can be cheaper than another ward: see [[Air pollution]], [[Noise]], [[Sewage]] and [[Waste collection]].

## Power cuts and money

Health buildings have generators for {{reliability.BACKUP_HOURS}} hours of cuts a month. They have nothing of the kind for water.

Who pays for the care is up to your government: see [[Health coverage]] and [[Charges at public health care]].

<page-list category="Health buildings" columns={["cost", "upkeep", "jobs"]} />
