# ADR-060: Prices Agree with Each Other, Not with Real Price Lists

## Status

**Accepted** - 2026-12-22

## Context

An audit of the catalog found prices far below real ones that still agree with their own kind: a
street at 22 a metre, a school seat at 300. It also found one price that agreed with nothing: the
small solar farm sold 300 kW around the clock for 60,000, eighteen times below the large farm per
kW, so it repaid itself in two months and beat every other supply.

## Decision

Civitas keeps its own money scale. A price is right when it agrees with its larger and smaller
siblings per unit and with what households, businesses and the treasury earn; real price lists
are a source of ratios, never of absolute figures. Nobody corrects a single street, school or
plant toward a real price on its own.

A type may sit well below its larger sibling per unit when its role says so:

- The diesel generator is cheap to build and dear to run: it is the starter, and its fuel follows
  the oil price.
- River pumps and wells cost little per unit because the river allowance and the aquifer cap them.
- Small gas mains and fibre cost more per unit than transmission mains and backbone fibre, which
  is how pipes and cables scale.

The small solar farm has no such role, so in new games it costs the large farm's price per kW:
60 kW for 330,000 with 130 a month of upkeep. A saved game keeps the catalog it was started with.

## Consequences

- A price change is reviewed against siblings per unit and against incomes, in one table.
- Changing one price moves the early game, so it lands with a run of the first three years on
  bare land and in a developed town.

## References

- [ADR-058](./ADR-058-large-power-supplies-and-how-they-deliver.md): the larger power supplies and
  their cost per kWh.
