# ADR-017: Simulated Governments Grow from Passive to Strategic

## Status

**Accepted** - 2026-12-20

## Background

From the first multi-city stage, the player governs one territory while the game runs the
province, the nation and neighbouring cities. The user chose how much those governments do.

## Context

Simulated governments could stay passive funders, follow simple rules, or pursue goals with
budgets, priorities and elections. Richer behaviour needs institutions that do not exist yet.

## Decision

Simulated governments advance in three steps, each through the same commands the player uses:

1. **Passive**: they collect taxes at fixed rates and fund by fixed rules, making no choices.
2. **Rule-based**, once regional budgets and works exist: explainable rules such as raising
   taxes under a deficit, widening a saturated road or building a plant when power runs short.
3. **Strategic**, once elections and legislatures exist: budgets, priorities, competition for
   resources and negotiation with the player.

Each aggregate city grows by its own simulation within the powers it holds: growth emerges
from its conditions, so some cities grow fast, some slowly and some not at all.

## Consequences

### Positive

- **Shippable early**: the first multi-city stage needs no AI.
- **Explainable**: every rule-based or strategic choice carries a reason the UI can show.
- **An uneven country**: city growth differs by mechanism, not by script.

### Negative

- **A static world at first**: passive governments do not react to the player.

## Alternatives Considered

- **Strategic governments from the start**: richest, but needs political rules first.
- **Scripted growth curves per city**: predictable, but breaks emergence from mechanisms.
