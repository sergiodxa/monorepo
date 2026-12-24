# ADR-243: Request Body Limits Are Router Middleware in `@sdxc/http`

## Status

Accepted - 2026-12-24

## Context

- Handlers read whole bodies with `request.text()`, `request.json()` and `formData()`. Remix limits
  the parts of a form, and nothing limited a body in general.
- `Content-Length` alone is not enough: a request may stream without one.
- The router's `formData()` reads the body before any route middleware runs, so a route cannot
  raise a limit the router already applied.

## Decision

1. `bodyLimit({ maxBytes, refuse })` lives in `@sdxc/http/middleware/body-limit`, beside
   `headRequests()`. It counts bytes with `limitBody` from `@sdxc/outbound`, which now takes a
   `Request` as well as a `Response`.
2. A declared length over the limit is answered `413` before the handler runs, with the body
   untouched. Any other body is capped by replacing `context.request`, which fetch-router passes to
   every later step.
3. Crossing the limit while reading is always answered `413`, whatever the handler returned or threw.
4. Limits nest and the smallest wins. A route lowers the router's limit with its own `bodyLimit()`.
   Raising one takes a `maxBytes` function on the router, which sees the context before anything is
   refused.
5. It goes ahead of everything that reads the body: `formData()`, `idempotency()`, payments.
6. An app mounts it when a handler reads a body. `civitas` and `dungeon-game` only answer `GET`, and
   `macos` serves only its own window, so they do without.

## Consequences

- One line bounds what a request can make an app hold in memory, and handlers keep reading
  `ctx.request` as before.
- A handler may have done part of its work before a streamed body crosses the limit. Read the body
  first, then write.
- A response already streaming when the limit is crossed cannot become a `413`; its body fails.
- A `GET` or `HEAD` that carries a body reaches the handler without it, since a `Request` with those
  methods cannot be rebuilt around a stream.
- `@sdxc/http` depends on `@sdxc/outbound`.
- workerd reports an unhandled rejection when `text()` reads a scripted stream that errors, even when
  the caller catches it. The response is unaffected.

## Alternatives Considered

- **A new `@sdxc/body-limit-middleware` package.** `@sdxc/http` already holds router middleware about
  HTTP itself, and this adds no package to publish.
- **The innermost limit wins.** The router's check would have to wait until a route is known, after
  `formData()` has read the body and possibly after a handler has started.
- **Limits only in each parser.** Every reader needs its own option and its own `413`.
