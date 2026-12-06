# ADR-216: Every cancellable `@sdxc/desktop` call takes an `AbortSignal`

## Status

**Accepted** - 2026-12-06

## Background

The native modules of `@sdxc/desktop` grew their own ways to stop work. Some had a `stop()` or
`cancel()` function to call later (`shazam.stop()`, `speech.stop()`), some answered an id to hand
back (`net`, `process`, `power.preventSleep`), and some could not be stopped at all. Callbacks into
app code (a Services or intents handler, a streamed body) gave the handler no way to learn that its
caller had gone. Each module taught its own pattern, and none matched the platform's.

## Decision

Anything a native module starts that can be cancelled takes `{ signal?: AbortSignal }`, and every
callback into app code whose caller can give up receives a `signal`.

- Aborting ends the work on the Swift side as well and settles the call with a failure, so a
  request's `signal` stops what the request started.
- A call whose signal is already aborted fails without reaching Swift.
- A stream of results is an `AsyncIterable` that ends when the signal aborts:
  `shazam.listen({ signal })` answers `Result<AsyncIterable<Song>>` in place of `listen()`,
  `on("shazam")` and `stop()`.
- Route middleware passes `context.request.signal` (as `guard()` does for Touch ID), so leaving a
  page cancels the native work behind it.
- A separate `stop()`, `cancel()` or id handed back only to cancel is removed rather than kept
  beside the signal.

## Consequences

- Cancelling looks the same in every module and the same as `fetch`, so an app passes one signal
  through a whole request.
- Modules with a stop function or a cancel id change their API, each in its own breaking commit.
- The Swift side of each cancellable call keeps the pending work by id and ends it on an
  `<module>.cancel` call, the pattern `auth.verify` set.
