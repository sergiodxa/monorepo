# ADR-001: A Burst Blocks the Demo Host

## Status

**Accepted** - 2027-01-01

## Background

The demos used to share the sdxc Worker. A scrape of invented products spent the same
budget the documentation site needed. Isolates cannot count a burst, and KV cannot safely
increment one.

## Decision

Every demo kind lives in this app at `/:slug`. At the start of every request the Worker
reads the KV key `blocked` and answers `503` while it is set. Every request reaches the
Worker, including a static file, so the flag covers the whole host.

A cron every fifteen minutes reads `workersInvocationsAdaptive` for this script. Crossing
8,000 requests in that window writes the flag for twenty minutes. A later run that still
sees a burst extends it to one hour, then six hours. A quiet run leaves the TTL to lift
the flag. A missing analytics token skips the run.

## Consequences

A burst stops the demos without taking sdxc.dev down. The cron cannot run if the account
spending limit has already stopped Workers. The analytics token must be set before the
first deploy that declares it.

## References

- [ADR-248](../ADR-248-demos-on-their-own-host.md)
