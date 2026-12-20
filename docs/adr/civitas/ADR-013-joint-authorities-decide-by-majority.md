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

A tie is decided by the authority's chair, the leader of the chamber, a role the scenario
assigns to one member.

## Consequences

### Positive

- **Familiar rule**: majority mirrors legislatures.
- **No single veto** blocks shared infrastructure.

### Negative

- **The chair's weight**: in a two-member authority such as the city and the province, every
  split vote is a tie, so the chair decides every contested command.

## Alternatives Considered

- **Unanimity**: protects every member, but any one blocks everything.
- **The funder decides**: simple, but turns members into advisers.
- **Weighted votes or a casting member chosen per vote** to break ties: more configurable, but
  less familiar than a chamber's leader.
