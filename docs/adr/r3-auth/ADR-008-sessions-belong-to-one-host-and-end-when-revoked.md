# ADR-008: Sessions Belong to One Host and End When Revoked

## Status

**Accepted** - 2026-12-16

## Background

The security review planned in ADR-235 looked at every way to sign in to r3-auth, at two-step
sign-in (ADR-007) and at sessions, before their first deploy.

## Context

- The session cookie was sent to every `*.sergiodxa.com` host and kept its id across a sign-in. A
  compromised blog could read a visitor's session, or plant one before they signed in.
- The account and admin areas trusted an access token for up to an hour, so a session revoked by a
  password reset could still add a passkey.
- The admin area asked for one step, and from it any app's two-step requirement can be turned off.
- An inbox alone could add a passkey to an account with an authenticator, then use it three days
  later to skip the wait and the warnings of a reset.
- Wrong emailed codes were counted after they were compared, so a burst of guesses got past the
  limit.

## Decision

**The session cookie is `__Host-auth:session`, with no `Domain`.** Apps sign people in through OpenID
Connect and never read it. Its id changes every time a person proves who they are.

**Each account and admin request reads its session row.** A revoked session stops at its next
request. Revoking sessions also ends sign-ins that are waiting on a step.

**The admin area requires the second step.** So do a person's passkeys, once they have an
authenticator. Both send the browser through this server's own sign-in with `acr_values=mfa`.

**A guess is counted before it is compared, and only in the browser that asked for the code.**

**A logout link signs out only the browser that opened it as the hinted person.** Without an
`id_token_hint`, or from another site's form, it asks first.

**A session opened by single sign-on ends with the one it came from**, at most 30 days after the
person last signed in.

## Consequences

- Deploying this signs every browser out of r3-auth once. Apps keep their own sessions.
- An admin without an authenticator sets one up the next time they open the admin area.
- Account and admin pages do one more database read per request.
- Anyone who knows an address can still use up the codes it may be sent in a day, which locks out
  a person whose only way in is email until the next day.

## Alternatives Considered

- **Shorter access tokens instead of reading the row.** This only narrows the window after a
  revocation, and renews more often.
- **Keep the shared cookie and encrypt it.** A copied cookie works without being read.

## References

- [Cookie name prefixes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie#cookie_prefixes)
- [OpenID Connect RP-Initiated Logout 1.0](https://openid.net/specs/openid-connect-rpinitiated-1_0.html)
