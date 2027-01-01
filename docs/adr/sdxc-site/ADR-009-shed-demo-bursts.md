# ADR-009: Shed a Demo Burst with a Cheap 503

## Status

**Accepted** - 2027-01-01, implemented 2027-01-01

## Background

The showcase demos are rendered by the same Worker as the rest of sdxc.dev. A scrape of those
URLs spends hundreds of milliseconds of CPU per response, and the account spending limit then
stops every Worker. The demos have little traffic of their own, so refusing them for a while
is cheaper than rendering each request.

## Context

- Demo addresses are `/showcase/:slug/demo`, the frames, streams and files under it,
  `/showcase/media/*`, and the former `/demo` addresses that redirect there.
- The Worker builds the router on every request. A refusal after that still pays for the
  middleware chain. A refusal before `createWebRouter()` is a path check and a small response.
- Isolates do not share memory. A counter in one isolate sees only the requests that isolate
  receives, which is enough to stop that isolate from rendering a burst.
- A person opening a demo loads the screen and a handful of frames. Forty demo requests in
  ten seconds on one isolate is above that and below a scrape.

## Decision

`shedDemoRequest` runs at the top of the Worker's `fetch`, before the router. When one isolate
has seen more than 40 demo requests in 10 seconds, demo paths answer `503` with `Retry-After`
and `Cache-Control: no-store` for five minutes. The showcase index, each case study, and every
other route keep serving.

The count lives in the isolate. There is no KV read on the request path, so a shed response
does not wait on storage.

## Consequences

- A burst costs one full render for each of the first 40 demo requests an isolate sees, then
  a 503 until the cooldown ends. If the burst continues, the isolate sheds again.
- A reader who lands on a demo while that isolate is shedding sees the plain 503. The rest of
  the site stays up.
- The spending limit is still account-wide. Shedding keeps demo CPU from climbing; it does not
  cap the bill by itself.
