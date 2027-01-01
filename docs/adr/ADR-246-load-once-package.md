# ADR-246: `@sdxc/load-once` Shares Work Between Requests

## Status

**Accepted** - 2026-12-31

## Context

- Cloudflare Workers never settle a promise whose request ended, and reject whoever waits for it from
  another request. A promise kept at module level to share a load therefore stays broken until the
  instance is replaced.
- It broke the wiki in production. Ten more packages and three apps kept promises the same way.
- The wrong code looks right, and the Workers test pool keeps promises alive across requests, so no
  test there can show the problem.
- Fixing each package by itself left the same lines in eleven of them.

## Decision

1. `loadOnce(load, { keep })` in `@sdxc/load-once` owns this. Code that shares work between requests
   calls it and never stores the promise.
2. It returns a function, so a shared value is called like the load it replaces.
3. The name says what a caller gets. `in-flight` was considered, and it names only the moment before
   the value arrives.
4. A load reports its own failure as a value inside the package. A wait that rejects can then only mean
   a lost load, which is the one case that starts again by itself.
5. A failure is never kept. `keep` decides about values, for loads that answer a `Result` or whose owner
   tracks expiry by itself.
6. The package has no dependencies, `@sdxc/result` included, so `@sdxc/lazy-route` stays small.
7. `test/ended-request.ts` runs a small Worker on plain `workerd`, where the problem shows. Code that
   shares a load is tested there in an `*.ended-request.test.ts` file.

## Consequences

- A load can run twice when its request ends halfway, so it must be safe to repeat.
- `@sdxc/lazy-route` tries a failed import again on the next request, where it used to keep the failure.
- Work that only awaits crypto or compression finishes within its request, and may keep its promise.
