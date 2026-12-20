# ADR-013: Joint Authorities Decide by Majority

## Status

**Accepted** - 2026-12-20

## Background

A joint authority (a government with `members`, such as the metropolitan commuter-rail
authority of the city and the province) holds powers its members exercise together. No
command uses one yet, so how members agree had to be chosen.

## Context

Options were unanimity, weighted votes, or deferring to the funder.

## Decision

A joint authority decides by majority of its members, as a congress does. A command issued in
its name takes effect when a majority of members approve it. Vote weights and quorum rules are
scenario data, so a scenario can give members unequal weight.

## Consequences

### Positive

- **Familiar rule**: majority mirrors legislatures.
- **No single veto** blocks shared infrastructure.

### Negative

- **Two-member authorities**: with the city and the province alone, a majority needs both, so a
  tie-break or weighting rule is required.

## Alternatives Considered

- **Unanimity**: protects every member, but any one blocks everything.
- **The funder decides**: simple, but turns members into advisers.

## Notes

The two-member case needs a weighting or tie-break rule before the first joint command ships.
