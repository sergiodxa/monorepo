# ADR-058: Large Power Supplies and How They Deliver

## Status

**Accepted** - 2026-12-22

## Background

A city's power comes from 400 kW diesel generators, 300 kW solar farms and a 600 kW regional
import that enters at one node. Diesel costs about 0.226 a kWh in fuel and upkeep against a
0.18 tariff, so every generator loses money, and a city of millions needs tens of thousands of
them. [ADR-052](./ADR-052-a-city-of-ten-million.md) measured that cost: utilities then dominate
a large city's day. The user approved a table of larger supplies on 2026-12-22.

## Context

- Lines cap what they carry: a street feeder 100,000 kW a segment, a transmission line
  1,000,000 kW. A ten-million city draws about 4.5 million kW.
- A building meets the lines at one node today, so everything it makes leaves over the few
  segments at that node.
- The regional import enters at one node, beside the highway connection.
- Gas mains exist, but nothing meters gas, and the regional city gate is 400 m³ a day.

## Decision

### The options

| Option                   | Size        | Build | Upkeep a month | Energy     | Cost per kWh | Land  | Available                  |
| ------------------------ | ----------- | ----- | -------------- | ---------- | ------------ | ----- | -------------------------- |
| Grid contract S          | 10 MW       | 150 k | 20 k           | 0.14 a kWh | 0.143        | 4×4   | from the start             |
| Grid contract M          | 100 MW      | 1.5 M | 200 k          | 0.12 a kWh | 0.123        | 8×8   | a city of 30,000 residents |
| Grid contract L          | 1 GW        | 12 M  | 2 M            | 0.10 a kWh | 0.103        | 15×15 | the near era               |
| Gas turbine, open cycle  | 50 MW       | 55 M  | 230 k          | gas at 35% | 0.096        | 12×12 | the present, with gas on   |
| Combined-cycle gas plant | 500 MW      | 900 M | 1.5 M          | gas at 58% | 0.063        | 32×32 | the present, with gas on   |
| Large solar farm         | 100 MW mean | 550 M | 220 k          | none       | 0.028        | 78×78 | the present                |

- Each build cost includes the substation and the connection to the region's grid or gas
  transmission, so a large supply needs nothing beyond the city's own lines.
- **Grid contracts** are a substation the region feeds: the city pays the contract's price for
  each kWh it draws, and the upkeep is the capacity charge. Contract L also opens by regional
  agreement once agreements can grant it.
- **Gas** costs 0.30 a m³ at 75 a barrel of oil and follows the oil price in proportion. A gas
  plant burns what its delivered energy needs at its efficiency; it does not draw on the city's
  gas mains or the city gate.
- **The large solar farm** follows the month's sunlight like the small one; tracking bifacial
  panels add their output share in the near era.
- These types are `scale: "major"`, so build lists can show them apart from everyday buildings.

### Delivery

- **Every edge.** A major supply meets the lines at every node along its edge in its
  component, joined inside the building without loss or limit. Its output leaves over all the
  segments at those nodes, so a substation steps down onto as many street feeders as touch it.
- **What each needs.** Ten feeders carry 1 GW. Contract S, contract M and the open-cycle
  turbine fit on the feeders at one or two street corners. The combined-cycle plant and the
  large solar farm need at least five feeders leaving them, which a 32×32 or 78×78 site meets on
  a street grid. Contract L needs ten feeders or a transmission line from its edge.
- **Many entry points.** Every plant and contract is its own entry to the region's grid, so a
  city spreads its supply over as many sites as it builds. The old regional import keeps its
  single entry and its 600 kW.
- **When lines are full.** The flow already limits what crosses a full segment and reports it;
  the component report names the segments and the design that relays them, so the player lays a
  transmission line or another substation where the advisor points.

### Dispatch

- Sources run in order of what a kWh costs: solar and other fuel-free plants, then gas, then
  contracts by price, then diesel, then the old regional import. A source's cost is its price
  or fuel cost per kWh less diesel's fuel cost, so diesel stays at zero and the import at one,
  the costs every network solved with before; water plants all stay at zero.
- The flow solves with these costs as each source's starting cost, so every node is served from
  the cheapest supply it can reach, and a city burns diesel only for what cheaper supplies cannot
  carry to it.
- Bills: contract energy at its price and gas at the month's gas price, both to the region,
  monthly, each owner for what its own supplies delivered.

### Saves

Existing saves gain the new types and keep everything they have. A network of diesel
generators, pumps, wells and the regional import solves exactly as before. A network with solar
farms changes: solar now runs before diesel and the import, so where it makes more than the
network needs, diesel idles, where before the order went by build order.

## Consequences

### Positive

- A city stops losing money on power as soon as it signs a contract.
- A ten-million city needs tens of large supplies instead of tens of thousands of small ones.
- The line limits stay as they are, and delivery uses the lines the player already lays.

### Negative

- A contract or gas plant placed away from any street delivers nothing until lines reach it.
- Networks with solar farms in old saves flow slightly differently, and diesel beside surplus
  solar burns less fuel than it did.

### Neutral

- Gas plants need the gas setting on, though they do not use the mains.

## Alternatives Considered

### Raising the street feeder's capacity

It would let one node carry a plant's output, but it changes every existing network's flows and
makes transmission lines pointless.

### Gas through the city gate and mains

A combined-cycle plant burns about 1.6 million m³ a day, four thousand times today's gate, and
the mains carry 60,000 m³. The gas transmission connection belongs in the plant's price like its
substation.

## References

- [ADR-005](./ADR-005-utilities-along-road-components.md),
  [ADR-023](./ADR-023-utility-networks-of-their-own.md),
  [ADR-052](./ADR-052-a-city-of-ten-million.md).

## Notes

The user approved the table on 2026-12-22: contracts at 0.14, 0.12 and 0.10, substations and the
gas supply in each price, solar at the game's density, contract M from about 30,000 residents,
and contract L in the near era or by regional agreement.
