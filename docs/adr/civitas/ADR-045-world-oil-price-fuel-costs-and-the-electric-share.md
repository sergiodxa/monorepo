# ADR-045: World Oil Price, Fuel Costs and the Electric Share

## Status

**Proposed** - 2026-12-22

## Background

The player should manage oil as a resource. Many things burn fuel: commuting cars, freight,
diesel generators and the backup power on clinics and hospitals. When the world price rises or
falls, the cost of everything that depends on fuel should follow. Subsidising fuel must delay
the switch to electric cars, and a fuel tax must speed it up, because households compare what
they actually pay at the pump with what they pay for electricity.

[ADR-024](./ADR-024-vehicle-fleets-electrification-and-progressive-inspection.md) plans fleets
as cohorts with a choice model and inspection. This record takes only its fleet-share idea, as
one aggregate electric share per city, and leaves cohorts, inspection and chargers to ADR-024.

## Context

- **Fuel has no price today.** Backup power buys diesel at a fixed `BACKUP_FUEL_PER_KWH`, and
  nothing else pays for fuel. Car trips have no money cost per kilometre yet. civitas-transport
  is adding commuting costs from assigned flows, and civitas-land-tech is adding pothole damage
  to the same per-trip car cost.
- **Policies are data** ([ADR-030](./ADR-030-policies-and-laws-as-data.md)): a mechanism key, a
  power whose holder enacts it, and bounded parameters.
- **History is monthly** ([ADR-041](./ADR-041-monthly-history-in-the-world-state.md)), and every
  system reports Why? reasons through its diagnostics
  ([ADR-042](./ADR-042-runtime-diagnostics-reported-by-each-system.md)).
- **Money moves only by transfers** between named accounts, so the money supply is conserved and
  every fuel payment has a payer, a payee and a reason.

## Decision

A new monthly `fuel` system owns the world oil price, the local fuel price, the city's electric
share and its fuel bill. Every other system reads prices from it and books its own fuel through
one function, so a price change reaches every fuel buyer in the same month.

### World oil price

- **A seeded monthly process** from `world.random("oil")`, in currency units per barrel:
  - a log price that reverts to a base level (`OIL_BASE_PRICE`, 75 per barrel) with a
    half-life of about two years, for the long swings;
  - monthly noise;
  - occasional shocks: a **supply cut** that lifts the price by 30–80%, or a **glut** that
    lowers it by 25–45%. Each decays over several months and is recorded as an event.
- **Per-game setting `oilMarket`**: `steady` (the base price, no noise, no shocks), `normal`,
  or `volatile` (twice the noise, three times the shock rate). Realistic uses `normal`; Relaxed
  and Sandbox use `steady`.
- **The country is a price taker.** Nothing the player's country does moves the world price. A
  city of this size could not move it, and a national oil market is out of scope.
- **History**: the world price is a monthly history series, like any other figure.

### Fuel price

- **Wholesale price per litre** = world price ÷ 159 litres per barrel, plus refining, transport
  and margin (`FUEL_MARKUP_PER_LITRE`).
- **Pass-through over a few months**: the local wholesale price moves a third of the way to the
  current wholesale level each month, so a shock reaches the pump over about a quarter.
- **Pump price** = local wholesale price + fuel tax − fuel subsidy, never below zero.
- **Two policies**, each held by the government with `taxation`, over its own territory:
  - `fuel-tax/per-litre`, a tax per litre paid by every fuel buyer to that government;
  - `fuel-subsidy/per-litre`, a subsidy per litre that the government pays to the supplier
    for every litre sold in its territory.

### Fuel demand

Each buyer books its fuel with `buyFuel(world, buyer, litres, use)`. It pays the wholesale part
to the supplier (`a-external` while fuel is imported), and the tax to the government that levies
it. The government pays the subsidy to the supplier. The uses:

| Use          | Litres                                                                               | Payer                 |
| ------------ | ------------------------------------------------------------------------------------ | --------------------- |
| `commuting`  | car vehicle-km from civitas-transport's assigned flows × L/km × (1 − electric share) | households            |
| `freight`    | truck-km × L/km                                                                      | businesses            |
| `generation` | diesel generators' kWh × L/kWh                                                       | the generator's owner |
| `backup`     | backup kWh × L/kWh, replacing the fixed `BACKUP_FUEL_PER_KWH`                        | the building's owner  |

Construction materials take a smaller pass-through: construction prices scale by
`1 + MATERIALS_FUEL_SHARE × (pump index − 1)`, where the pump index is the pump price over its
price at founding.

### Electric share of the fleet

- **One share per city**, between 0 and 1. The scenario sets it at founding (0 for Buenos
  Aires in 2025, before electric cars are common).
- **Each month a fixed share of the fleet turns over** (`FLEET_TURNOVER_PER_MONTH`, about 1/144:
  a car lasts about twelve years). New cars are electric at a target share; the city share moves
  toward it by the turnover, so it changes slowly.
- **The target compares what households pay**:
  - combustion: the pump price, after fuel tax and subsidy, × litres per km;
  - electric: the retail household electricity tariff, after its own subsidies, × kWh per km;
  - the target is the era's availability (0 before electric cars exist, rising by era) × a
    logistic of the relative saving per km.

  It never reads the world price directly. A fuel subsidy lowers the pump price and slows
  adoption; a fuel tax speeds it up. Removing a subsidy raises the target at once, but the share
  catches up only as the fleet turns over.

- **Electric cars draw on the electricity network**: electric vehicle-km × kWh per km adds to the
  households' electricity demand, spread over homes in proportion to residents.

### Effects through transfers

- **Households** pay for commuting fuel, which lowers their disposable income.
- **Commuting cost per km** is one shared function, `carCostPerKm(world)`: energy (fuel or
  electricity, weighted by the electric share) from this system, plus wear and damage from
  civitas-land-tech. civitas-transport's commuting cost uses it, and so through it land premiums
  and migration feel the fuel price.
- **Electricity** generated by diesel costs more when fuel is dear, through the generators'
  `generation` fuel.
- **Businesses** pay for freight fuel, and that moves their costs and margins.
- **Governments** collect fuel tax or pay fuel subsidy, each under its own ledger reason
  (`fuel-tax`, `fuel-subsidy`), so the treasury shows what fuel policy costs or earns.

### Supply

Fuel is imported: the supplier account is `a-external`. A supply hook,
`fuelSupplier(world)`, names who sells the city its fuel. When civitas-geo's oil deposits
([ADR-037](./ADR-037-soil-layer-and-finite-resource-deposits.md)) gain wells and refining, a
domestic supplier replaces the import for its output, and sells any surplus at the world price as
export income. This pass builds no wells.

### Telling the player

- **Stats** `fuel`: the world price and its 12-month trend, the pump price and its parts
  (wholesale, tax, subsidy), litres and the bill by use for the last month, and the electric
  share with its target.
- **History series**: world price, pump price, monthly fuel bill, electric share.
- **News**: an event for each shock as it starts ("Oil supply cut: world price up 60%").
- **Why?**:
  - `fuel-prices`, when fuel is the largest rise in households' costs or in a budget;
  - `fuel-subsidy-slows-electric`, when a subsidy keeps the electric target more than 5 points
    below what it would be without it.

### State, order and saves

- **`world.data.fuel`** holds the world price, its regime and any shock in progress, the local
  wholesale price, the electric share, and last month's litres and bill by use. A new save
  version migrates older saves to the base price, no shock and a share of 0. The version number
  comes from the coordinator.
- **The `fuel` system** runs monthly, in `declare`, before the systems that book fuel, so they
  all read the same month's prices.
- **Invariants**:
  - every price is finite and non-negative, and the electric share is between 0 and 1;
  - last month's fuel bill equals its litres times the prices booked, by use;
  - fuel transfers conserve money: the supplier receives what buyers paid plus the subsidy,
    minus the tax.

## Consequences

### Positive

- **Fuel is one resource with one price**, so a shock reaches commuting, freight, power and
  construction in the same month, each through its own transfer.
- **The electric switch follows what households pay**, so fuel policy changes adoption in the
  direction a player expects, and slowly enough to feel real.
- **Experiments can measure fuel policy**: tax against subsidy, steady against volatile markets.

### Negative

- **Several systems change at once**: commuting cost, freight, generation and backup power all
  call `buyFuel`, so this lands in coordinated steps with civitas-transport and
  civitas-land-tech.
- **One aggregate electric share** cannot show who switches first. ADR-024's cohorts can replace
  it later without changing the prices or the transfers.

## Implementation Plan

1. **World oil price**: the process, the `oilMarket` setting, state, save migration, history
   and the shock events.
2. **Fuel price**: wholesale with pass-through, the pump price, and the fuel tax and subsidy
   policies.
3. **Fuel demand** through `buyFuel`: commuting (with civitas-transport), freight, generation,
   backup power (with civitas-land-tech), and the construction pass-through.
4. **Electric share**: turnover, the target from pump price and tariff, and the electricity
   demand of electric cars, with a test for each direction of fuel policy.
5. **Effects and `carCostPerKm`**, shared with civitas-transport and civitas-land-tech.
6. **Supply hook**, agreed with civitas-geo; no wells.
7. **Player-facing data** for civitas-ui: stats, history, news and Why? reasons.

## Alternatives Considered

### A fixed fuel price per use

It is simple, but a shock would not reach anything, and the player could not see oil as one
resource.

### Electric share from the world price

The world price is what an economist watches, but households see the pump. Using it would make
fuel subsidies have no effect on adoption, which contradicts what a player expects.

### Vehicle cohorts now

ADR-024's cohorts give age profiles and inspection, but cost a few hundred rows per city and a
choice model. One share delivers the policy behaviour asked for, and cohorts can replace it
later.
