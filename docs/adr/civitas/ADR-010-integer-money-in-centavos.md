# ADR-010: Integer Money in Centavos

## Status

**Accepted** - 2026-12-20 (implementation in progress)

## Background

The simulation principles require consistent monetary transactions without floating-point
accounting errors. Balances and transfers are currently floats, and prices such as 0.14 per
kWh accumulate rounding error over long runs.

## Context

`world.transfer` moves any fractional amount, so totals drift from the sum of their parts, and
a conservation check can only compare within a tolerance.

## Decision

Money is held as integers in centavos, the scenario currency's minor unit. Prices may keep
fractional rates, but every transfer rounds once, where a price times a quantity becomes an
amount, and balances, ledgers and transfers are integers.

## Consequences

### Positive

- **Exact accounting**: the sum of all balances is exactly constant except at unbounded
  accounts.
- **Exact tests**: conservation and ledger identities compare with equality.

### Negative

- **A save migration**: existing balances convert to centavos.
- **Rounding rules**: each conversion point has to choose how it rounds.

## Alternatives Considered

- **Floats rounded on display**: no change, but errors still accumulate.
- **A decimal library**: exact, but slower and heavier than integers.
