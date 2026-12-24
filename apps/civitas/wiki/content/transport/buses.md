---
title: Bus lines
aliases: [Buses]
---

A bus line takes drivers off the road and carries those who have no car. It rarely pays for itself: the city covers what the fares don't.

## Starting a line

1. Build a [[Bus depot]] on a street. The buses sleep there, and it has room for a limited number.
2. Draw the line: click the corner where it starts, then the corners it goes through. The stops place themselves, one every {{buses.STOP_SPACING_METERS}} m or so.
3. Choose how often a bus comes. More often attracts more riders and needs more buses.

Before you pay, the card shows the riders, the buses, the fares and what the city will have to put in. Each bus costs {{money transit.TRANSIT_VEHICLES.bus-diesel.price}}.

## A good line

People walk up to {{buses.MAX_WALK_METERS}} m to a stop, and take the bus when it suits them better than driving. So a line works when it:

- joins many homes with many jobs;
- goes fairly straight, without a tour of the city;
- comes often: up to {{commands.MAX_BUS_FREQUENCY}} buses an hour.

If the card says that nobody would use it, one of those is missing.

The transport advisor suggests a line when it finds enough drivers making the same trip. You can accept it as it is.

## Looking after it

- **Buses are full:** people are left at the stop and drive instead. Add buses.
- **Buses are empty:** run fewer. The extra ones are sold for {{percent commands.BUS_RESALE_SHARE}} of their price.
- **Buses run late:** the road is jammed. The city buys more buses to keep the schedule, so it pays to fix the [[Traffic|traffic]].

Buses last {{buses.BUS_LIFE_YEARS}} years, and their replacement is part of the running cost.

## The fare

A ride costs {{price buses.DEFAULT_FARE}} unless you change it with [[Bus fares]]. Free buses carry more people, and the city pays for all of it.
