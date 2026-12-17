# ADR-237: `@sdxc/media-safety` Checks Uploads Behind a Provider Contract

## Status

**Accepted** - 2026-12-17

## Background

Auth stores pictures that people upload. The services that know child abuse material, such as
Arachnid Shield and PhotoDNA, each have their own API, their own application process and their own
way to describe a match. The first plan was a client for Arachnid Shield alone.

## Context

- Both services match known files only. Neither judges a new one.
- Access is given after an application, so an app is written before it has credentials, and can
  be turned down by one service and accepted by another.
- A test can never use a real match, so something has to pretend.
- Cloudflare's own scan covers cached content only, after it was served.

## Decision

1. The package is named for the job, `@sdxc/media-safety`, and each service is a provider at
   `./providers/<name>`, the shape `@sdxc/billing` has. Arachnid Shield is the first.
2. The contract is one method, `scan`, over a file or an address. It answers a match or `null`,
   and the file's digest.
3. A category the package does not know is reported as `other`, and is still a match.
4. A failure is its own outcome. The package never turns "not checked" into "nothing found".
5. `./providers/memory` reports whatever a test scripts.

## Consequences

- An app changes service by changing one constructor.
- What to do on a match, and on an outage, stays with each app.
- PhotoDNA is added when an app needs it.

## Alternatives Considered

- **`@sdxc/arachnid-shield`.** Every app would write its own contract around it to test, and to
  change service.
- **Arachnid's own SDK.** It reads files with `fs` and sends with `axios`, which brings Node
  modules into a Worker.
