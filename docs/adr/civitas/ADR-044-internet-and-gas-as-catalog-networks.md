# ADR-044: Internet and Gas as Catalog Networks

## Status

**Accepted** - 2026-12-22

## Background

The player should treat everything that needs production plus distribution as one kind of
thing: power, water, internet, gas. [ADR-023](./ADR-023-utility-networks-of-their-own.md) gives
electricity and water segment graphs of their own, and its first step keeps the list of networks
as catalog data, so a network is one entry naming its unit, its designs, whether streets lay it,
and the building capabilities that produce and draw it. The page builds its Networks menu from
that list.

Two networks are still missing. national-infrastructure.md §13 asks for Internet access as a core
utility (backbone, regional and local fibre, coverage, capacity) modelled at aggregate level and
never as packets. [ADR-036](./ADR-036-seasonal-climate-and-water-sources.md) left heating out
"until a gas or heat network exists", since Buenos Aires heats mostly with gas.

## Context

- **The kernel already exists.** Lines trace from their own layer into nodes and segments,
  keep ids through edits, and form components a building joins through its footprint edge.
  Stage 1 pools each component's supply and shares it in proportion to demand.
- **Every network enters from the region.** Electricity and water already import through the
  highway's entry, up to a configured capacity.
- **Shortages must be felt.** A network with no consequence is cosmetic; each needs an effect
  the player notices and that the Why? panel explains.
- **Settings decide doubtful rules.** A rule a player may reasonably want off is a per-game
  setting, on in Realistic.

## Decision

Internet and gas are two more entries in the network catalog, solved by the same stage-1
pooling as electricity and water, each with its own shortage effect and setting.

### Internet

| Field    | Value                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit     | Mbps of peak-hour capacity, metered in GB (1 Mbps for an hour is 0.45 GB)                                                                        |
| Designs  | `fibre` distribution (streets lay it), `backbone-fibre` trunk                                                                                    |
| Source   | the regional backbone at the highway's entry, up to `connections.internetImport`                                                                 |
| Producer | a `backbone link` building: a point of presence that adds capacity to its own component, for a district the highway's component does not reach   |
| Demand   | `internetDemand` on every building type: per household for homes, per job for shops, offices and industry, more per seat for schools and clinics |

Coverage is the share of buildings whose footprint touches a fibre line; capacity is the share
of the component's peak demand its supply meets. Neither latency nor traffic is modelled.

**Shortage effect.** A building's internet service scales its productivity: shops, offices,
schools and clinics run at `0.6 + 0.4 × service` of their output, and homes count service among
the amenities that decide whether households move in. A town with no fibre still works, slowly.

### Gas

| Field    | Value                                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Unit     | m³ a day, metered in m³                                                                                                        |
| Designs  | `gas-main` distribution (streets lay it), `gas-transmission` main                                                              |
| Source   | the regional city gate at the highway's entry, up to `connections.gasImport`                                                   |
| Producer | none in the core pack; a gas field from [ADR-037](./ADR-037-soil-layer-and-finite-resource-deposits.md)'s deposits may add one |
| Demand   | `gasDemand` for cooking and hot water per resident, plus heating: `heating` capability × the month's heating degrees           |

**Heating hook.** civitas-geo's `climate.ts` exports `heatingLoad(heating, weather)`, the mirror
of `coolingLoad`: `heating × max(0, HEATING_BASE_TEMPERATURE − weather.temperature)`, with the
base at 16 °C. Buildings declare `heating` the way they declare `cooling`.

**Without gas, heat is electric.** A building off the gas network, or in a game with gas off,
heats with electricity at a coefficient that turns each m³ of gas into its kWh at a heat pump's
efficiency, so a city without mains sees a winter power peak instead of free warmth.

**Shortage effect.** A building on the gas network whose component is short goes cold: homes
lose residents' satisfaction in proportion to the heating left unmet, which raises move-outs in
winter, and industry with process heat loses output like a power shortage.

### Settings

| Setting    | Values      | Realistic | Relaxed | Sandbox |
| ---------- | ----------- | --------- | ------- | ------- |
| `internet` | `on`, `off` | `on`      | `on`    | `off`   |
| `gas`      | `on`, `off` | `on`      | `on`    | `off`   |

With `internet` off, demand is zero and productivity ignores service. With `gas` off, the gas
network is hidden and every building heats electrically. Sandbox switches both off for the same
reason it waives sewers: fewer chores while building freely.

### Why?

Each shortage reports through the utilities diagnostics as electricity's and water's do: a
component short of supply (`utility.short` with the network's name), a building off every line
(`utility.uncovered`), and for gas, `utility.electric-heating` on a building heating with power.

## Consequences

- **Positive:** adding internet and gas needs catalog entries, capabilities and two effects,
  with no new path in saves, commands, tracing or the menu.
- **Positive:** winter now loads the city, and the choice between laying mains and accepting a
  power peak is a real one.
- **Negative:** every building type gains up to three capabilities, so content packs grow.
- **Negative:** gas and internet add two more networks to keep supplied, which Relaxed keeps;
  a player who finds them tedious turns them off.

## Implementation Plan

Each step is one `feat(civitas)` commit, after ADR-023's steps.

1. **Catalog entries and capabilities.** `internet` and `gas` in `NETWORKS`; `internetDemand`,
   `gasDemand`, `heating` and the producers' capabilities on core building types; the two
   settings; config imports. Streets lay them when their setting is on.
2. **Heating hook.** `heatingLoad` in `climate.ts`, agreed with civitas-geo, and electric heating
   for buildings off gas.
3. **Shortage effects.** Productivity from internet service, cold homes from gas shortage.
4. **Why?** The diagnostics above, and their locale keys.

## Alternatives Considered

### Internet as a coverage radius from towers

Simple and familiar, but it ignores the fibre a district needs and has no capacity to run short.
Fixed and mobile access both ride the same backbone, so fibre along streets models what limits
a city.

### Heating with electricity only

ADR-036 rejected it: in a gas-heated city it overstates winter power and removes a choice. It
survives as the fallback for buildings off the gas network.

## Notes

The user asked (2026-12-22) for one kind of network for everything that needs production plus
distribution, starting with internet and gas before transit.
