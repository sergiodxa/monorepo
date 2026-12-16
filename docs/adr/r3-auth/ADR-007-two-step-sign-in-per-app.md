# ADR-007: Two-Step Sign-In, Required per App

## Status

**Accepted** - 2026-12-16

## Background

Every app signs people in through r3-auth. Some, like a blog, need only to know who someone is.
Others, like Uptime or an admin area, protect things worth a second proof. Passkeys replace the
password here, so a password and a passkey are two first steps, not two factors.

## Context

- Asking everyone for a second factor would cost the readers of a blog a step they gain nothing
  from. Letting each app build its own would give people one setup per app.
- A person is often already signed in through another app when they open one that needs more.
- The only contact r3-auth has for a person is an email address. Someone who reads that inbox can
  already sign in with a code, so an inbox alone cannot also remove the second factor.

## Decision

**The second step is a code from an authenticator app (TOTP)**, after any first step. A person sets
it up once, for every app.

**An app asks for it in two ways.** A client has a `second_factor_required` setting. Any client can
also send `acr_values=mfa`, with `max_age` when the proof has to be recent. ID tokens say what was
proved in `acr`, `amr` and `auth_time`.

**It is asked only when an app wants it.** The session row records when each step was proved. A
browser already signed in is asked for the second step alone. Someone with no authenticator sets one
up there, and that counts as the second step.

**The browser's sign-in is the session row of its last sign-in.** Before, only the account area's
own session gave single sign-on. Now signing in to any app does, and ending that session ends it.

**Turning the setting on reaches people already signed in.** A refresh token whose session has no
second step is refused for a client that requires it, so they are asked within an hour.

**Recovery is as strong as what proves it:**

| What the person still has                    | Result                               |
| -------------------------------------------- | ------------------------------------ |
| A recovery code                              | In at once; the code is spent        |
| A passkey at least 3 days old, and the inbox | Reset at once                        |
| The inbox alone, or with a newer passkey     | Reset after 3 days, finishable for 7 |

A waiting reset mails its owner when it starts and every day, with a link that stops it without
signing in. Using the authenticator also stops it. The passkey has an age limit because an inbox
alone is enough to add one.

**Stored secrets are useless without the Worker's secret.** The authenticator secret is encrypted
and recovery codes are keyed hashes, with keys derived from `TWO_STEP_SECRET`. A code works once, and
wrong ones lock the authenticator for 15 minutes after five, doubling up to a day.

## Consequences

- Signing in to one app signs a browser in to the others, which shows no sign-in page.
- `TWO_STEP_SECRET` has to exist before the first deploy, and cannot be rotated without everyone
  setting their authenticator up again.
- Anyone can lock a person's authenticator after passing that person's first step. Recovery codes
  still work during a lock.
- A phishing page can relay a TOTP code. Security keys would close that, and can be added as another
  second step later.

## Alternatives Considered

- **Always ask people who set it up.** Simpler to explain, but it makes setting it up early a
  penalty on every app that does not need it.
- **A passkey as the second step.** Rejected, since the same passkey could then be used for both
  steps.
- **Reset by email alone, at once.** Rejected, since the second step would then protect nothing from
  someone who reads the inbox.

## References

- [RFC 6238: TOTP](https://www.rfc-editor.org/rfc/rfc6238)
- [RFC 8176: Authentication Method Reference Values](https://www.rfc-editor.org/rfc/rfc8176)
- [OpenID Connect Core 1.0: Authentication Request](https://openid.net/specs/openid-connect-core-1_0.html#AuthRequest)
