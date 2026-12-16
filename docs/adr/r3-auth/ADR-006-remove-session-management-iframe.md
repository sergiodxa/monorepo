# ADR-006: Remove the Session Management Iframe

## Status

**Accepted** - 2026-12-16

## Background

r3-auth served `/oidc/check-session`, the iframe from OpenID Connect Session Management 1.0. A
relying party embeds it and asks whether its `session_state` is still current. The page read the
`op_browser_state` cookie from script, but the cookie was set with `HttpOnly`, so the script never
saw it.

## Context

The page was tested in Chromium, Firefox and WebKit with a correct `session_state`:

- With `HttpOnly`, it always answered `changed`.
- Without `HttpOnly`, it answered `unchanged` to a relying party on the same site. On another site
  it did so only in Chromium with third-party cookies allowed. Firefox, WebKit and Chromium with
  those cookies blocked answered `changed`.

Two more gaps would remain without `HttpOnly`. A person already signed in who opened a second app
got no `session_state`, and every new sign-in replaced the cookie, which made earlier apps see
`changed`. No app in this repository used the page.

## Decision

Remove the endpoint, the `op_browser_state` cookie, the `session_state` response parameter and the
`check_session_iframe` discovery field. Relying parties learn that a session ended through
back-channel and front-channel logout.

## Consequences

- A relying party that embedded the page gets a 404. It was always told `changed` before, so it
  loses no working check.
- Every page of this server now refuses to be framed, with no exception.
- `op_browser_state` cookies already in browsers are ignored and expire within 30 days.

## Alternatives Considered

- **Drop `HttpOnly` from the cookie.** The exposure is low, since the value is random and grants no
  access. It was rejected because the check would still fail for relying parties on other sites in
  browsers that block or partition third-party cookies.

## References

- [OpenID Connect Session Management 1.0](https://openid.net/specs/openid-connect-session-1_0.html)
- [OpenID Connect Back-Channel Logout 1.0](https://openid.net/specs/openid-connect-backchannel-1_0.html)
