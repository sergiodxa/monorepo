# ADR-014: Cache Pictures and Logos on Cloudflare

## Status

**Accepted** - 2026-12-17

## Background

Every app shows pictures from `/user/:username/avatar`, so one person's picture is asked for by
everyone who sees it. Each of those requests ran this worker, read D1 and read R2 to send the same
bytes. A browser's own copy helps only the person who already has it.

Workers Cache answers before the worker runs, and a request it answers is billed as a request with
no CPU time. It is switched on for a whole worker, though, and its key ignores cookies: a page that
says nothing about caching is kept for two hours and shown to whoever asks next.

## Decision

1. **Pictures and logos are the only answers Cloudflare keeps.** An address without the current
   version is kept for a day there and five minutes in a browser. An address whose `v` is the
   current version is kept for a year in both.
2. **Everything else is marked `private, no-store`** by the router's `workersCache` middleware unless
   it states a lifetime of its own. A test asks for every GET route of the registry, signed out and
   as a signed-in administrator, and fails on an answer Cloudflare could reuse.
3. **Each copy carries its owner's tag**, `picture:<subject id>` or `logo:<client id>`, and a change is
   followed by clearing that tag. A username or display name counts as a change: one is in the
   address, and the other decides the letter of a drawn picture.
4. **A purge that fails is logged and the change stands.** The day-long lifetime bounds how long the
   old copy can be seen.
5. **A deploy starts on an empty cache**, so a deploy also retires a wrong answer.

## Alternatives

- **A public domain for the bucket**: serves files without a worker, but not the drawn pictures, the
  redirects, or an address that follows a username.
- **The zone's own cache in front of the worker**: needs a cache rule kept outside the repository.

## Consequences

- Requests for this worker's static files count as requests too once its cache is on.
- A route that should be cached has to say so and be listed in the test.
- A picture an app copied into its own database or cache is out of reach of a purge.
