# ADR-017: Limit How Old a Sign-In May Be, per App

## Status

**Accepted** - 2026-12-17

## Background

A sign-in lasts 30 days for every app. Some apps protect more than others: Uptime may want people to
prove who they are again after a week, while a blog never needs to.

## Context

- An app that signs someone out by itself gains nothing while r3-auth still remembers them: opening
  the app again lets them straight back in.
- An app can already send `max_age` to `/authorize`, but nothing checks the age when it renews its
  tokens, so an app open every day was never asked again.
- OpenID Connect has client metadata for this, `default_max_age`, which a request's own `max_age`
  overrides, even with a longer one.

## Decision

**A client may carry a limit**, chosen on its page: 1, 3, 7 or 14 days, or none. It is none until
someone chooses one.

**It is a limit, and not a default.** The shorter of the client's limit and the request's `max_age`
decides. An app asks for a fresher sign-in before something sensitive, and no request can loosen
what its owner set.

**The age counts from the last proof**, the second step when there was one. Opening another app on an
existing sign-in proves nothing, so it does not start the count again.

**It is checked twice:** when the app is opened, and when its tokens are renewed. Choosing a limit
therefore reaches people already signed in within the hour their access token lasts.

## Consequences

- An app needs no change. It sends someone to sign in when a renewal is refused, as it already does.
- Someone in the middle of work is sent to sign in when the limit passes.
- For an app that requires two steps, a code from the authenticator app is enough to start the count
  again.

## Alternatives Considered

- **Leave it to each app.** Rejected, since only r3-auth knows when the person last proved anything.
- **`default_max_age` as OpenID defines it.** Rejected, since an app's request could loosen it.

## References

- [OpenID Connect Core 1.0: Authentication Request](https://openid.net/specs/openid-connect-core-1_0.html#AuthRequest)
- [OpenID Connect Dynamic Client Registration 1.0: Client Metadata](https://openid.net/specs/openid-connect-registration-1_0.html#ClientMetadata)
