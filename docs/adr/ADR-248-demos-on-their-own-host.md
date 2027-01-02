# ADR-248: Demos Run on Their Own Host, and Bundle Pages Are Files

## Status

**Accepted** - 2027-01-01

## Background

Every demo and every documentation page on sdxc.dev invoked the same Worker. A scrape of the
demos spent the account's Worker budget, and a stored documentation page still paid for a
render. Raising the spending limit was ruled out.

## Decision

- Every demo kind moves to `apps/sdxc-demos`, served at `https://demo.sdxc.dev/:slug`. Case
  studies stay on sdxc.dev and link there. Old demo addresses on sdxc.dev answer `308`.
- The demo Worker reads a KV flag at the start of every request and answers `503` while it
  is set. A fifteen-minute cron reads `workersInvocationsAdaptive` and writes or extends the
  flag when the last window crosses 8,000 requests. The first block lasts twenty minutes,
  then one hour, then six hours. The TTL lifts it.
- GET pages whose inputs are in the sdxc.dev bundle are written as static files after the
  build. The Worker remains for search, stats, contact, feedback, MCP, health, social cards,
  Markdown that is not stored, and the KV frames. Home, philosophy, sponsors and the
  changelog keep those frames lazy.
- Frame responses for those KV regions may be reused by the browser for one hour. Workers
  Caching stays off on the static-site Worker, because it would also bill asset requests.
- The package-manager choice moves to `localStorage`, restored by an inline script before
  paint. Docs `?filter=` is applied in the browser on a stored page.

## Consequences

A scrape of the demos spends the demo Worker's budget and can be refused without taking
sdxc.dev down. A documentation page that matches a stored file costs no Worker invocation.
The analytics token and the `demo.sdxc.dev` domain must exist before the first demos deploy.
The cron cannot run if the spending limit has already stopped Workers.

## Alternatives Considered

- An in-memory shed on the sdxc Worker: isolates are not a global counter, and the demos
  would still share the documentation Worker's budget.
- Workers Caching on sdxc.dev: asset requests would be billed.

## References

- [ADR-006](./sdxc-site/ADR-006-showcase-merges-the-demos.md)
- [ADR-009](./sdxc-site/ADR-009-bundle-pages-are-static-files.md)
- [ADR-001](./sdxc-demos/ADR-001-burst-block.md)
