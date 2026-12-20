# ADR-010: Integer Money in Centavos

## Status

**Implemented** - 2026-12-20 (chosen by the user)

## Background

The simulation principles require consistent monetary transactions without floating-point
accounting errors. Balances and transfers were floats, and prices such as 0.14 per kWh
accumulated rounding error over long runs, so a conservation check could only compare within a
tolerance.

## Context

Money needs exact sums without giving up fractional prices and rates, at magnitudes from a
single utility bill to a national budget, in saves that stay plain JSON.

## Decision

Every balance, transfer and ledger entry is a whole number of centavos. Prices, catalog costs,
`startingFunds` and `startingInvestment` stay in currency units, and rates may be fractional.
A computed amount rounds once, where it is charged, half to even (banker's rounding), so many
small charges round up as often as down.

`money.ts` exports `CENTAVOS_PER_UNIT` (100), `toCentavos(units)`, `roundCentavos(centavos)` and
`toUnits(centavos)`. `toCentavos` clears float noise at a millionth of a centavo before rounding,
so it stays exact at national-budget magnitudes. `world.transfer` moves nothing, returning 0,
for an amount that is no positive safe integer. Command costs and the `insufficient-funds`
detail are in centavos. Saves moved to version 6, which converts every balance and ledger entry
with `toCentavos`.

## Consequences

### Positive

- **Exact accounting**: the sum of all balances changes only at unbounded accounts, exactly.
- **Exact tests**: the invariant tests require exact conservation, integer balances and every
  ledger reason netting to 0.
- **Readable data**: prices stay in the units a designer thinks in.

### Negative

- **Two units in the code**: an amount in centavos must never mix with a price in units; every
  charge names its `toCentavos` or `roundCentavos` point.
- **Sub-centavo charges vanish**: an amount that rounds to 0 moves nothing.

## Alternatives Considered

- **B: integer whole units**: simpler, but small charges are lost to rounding unless each
  account carries a remainder.
- **C: `BigInt` centavos**: unbounded, but saves need string encoding, arithmetic mixes types
  and hot paths slow down.
- **D: floats rounded to two decimals at each transfer**: no type change, but error still
  accumulates.
