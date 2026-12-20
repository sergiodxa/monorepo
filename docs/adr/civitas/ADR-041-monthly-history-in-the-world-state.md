# ADR-041: Monthly History in the World State

## Status

**Implemented** - 2026-12-20

## Background

The simulation principles ask that the player can see how the city changed over time.
Before this, the engine kept only the latest `stats` and the ledger's current and previous
month, so no chart or experiment could look back further.

## Context

History has to survive save and restore, reach headless runs and experiments, and reach the
page's mirror cheaply, without growing a save without limit.

## Decision

`WorldState.history` is an array of monthly records, oldest first, trimmed past
`config.historyMonths` (240 by default, a per-game setting). A `history` system runs monthly,
after the economy, owns the array and appends the month just closed: census counts, the
month's population flows, the treasury balance, the income and expenses of the treasury,
households and businesses, utility supply and demand, and demand by zone. The page receives
one `history` change a month.

## Consequences

### Positive

- **Plain, readable JSON**: a record reads on its own, and a new metric is one optional field.
- **Bounded size**: about 40 KB at the 240-month cap.
- **Everywhere state goes**: saves, restores, headless runs and experiments all carry it.

### Negative

- **Charts transpose**: a chart reads one field across records rather than a ready column.
- **Trimming shifts the array** once a month, which costs nothing at this size.

## Alternatives Considered

- **B: columnar series** (`{ months: [], population: [], … }`): about 25 KB and ready for
  charts, but every column must stay the same length, and a new metric needs a backfilled
  column.
- **C: a ring buffer with a head index**: no shifting, but the order is implicit and both the
  save and the mirror must handle the wrap, for no gain at 240 entries.
- **D: history outside `WorldState`**, kept by the page or host: lean saves, but lost on restore
  unless saved separately, absent from headless runs and experiments, and against the rule
  that a save holds the authoritative state.
