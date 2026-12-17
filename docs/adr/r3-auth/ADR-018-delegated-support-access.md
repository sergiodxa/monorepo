# ADR-018: Open One App as Someone Else, With Their Permission

## Status

**Accepted** - 2026-12-17

## Background

Helping someone with an app sometimes means seeing what they see. An administrator had no way to do
that except asking for screenshots or reading the app's database.

## Context

- RFC 8693 §1.1 separates impersonation, where nobody can tell the two people apart, from delegation,
  where the token says who is acting. §4.1 defines the `act` claim that carries it.
- An app that has never heard of delegation reads `sub` and treats the visitor as the person.
- OpenID Connect already lets a provider start a sign-in at an app: `initiate_login_uri`, opened with
  `iss` and `login_hint`, which the app has to send back on its authorization request.
- An administrator's own account is the most valuable one on this server.

## Decision

**It is delegation, never impersonation.** The tokens name the person in `sub` and the administrator in
`act`, so an app can show who is there and record both.

**One app at a time, for a reason, with the person's yes.** An administrator asks for one app the
person already uses and writes why. The person gets an email, signs in, and allows or declines it on a
page in their account. The link in the email carries no power of its own.

| Step                        | Lasts  |
| --------------------------- | ------ |
| A request waiting           | 3 days |
| An allowed request, to open | 1 day  |
| One visit                   | 1 hour |

A visit can be opened again while the request is still allowed. Someone who needs help answers within
days, and a permission nobody remembers giving should not work a week later.

**An app takes part by registering where its visits start.** That address is the app's statement that it
reads `act`. Without one the app is never offered, so no app receives such a token unaware.

**An administrator asks for the app's own permissions.** They are the ones AI tools ask for
([ADR-020](./ADR-020-ai-tools-connect-to-one-app.md)), so an app checks one list whoever is acting.
The request starts with those that change nothing, the person reads each one before answering, and
`support_scope` carries what they allowed. Auth cannot enforce it: the app refuses everything else.

**Auth itself and other administrators are out of reach.** A visit to either would turn one
administrator's session into every account.

**Each visit needs a code from the last 10 minutes**, checked when the visit opens. A visit gets no
refresh token, and its tokens end with it.

**The person can end it at any moment, and hears about each visit.** Ending deletes the session, and the
app gets a logout token naming that session alone, so the person's own sign-in there stays. Every request
stays listed in their account with who asked, why, and when it was last opened.

## Consequences

- An app that keeps its own session past the hour keeps the visit open. It has to end its session with
  the token and listen for the logout token.
- Signing out everywhere ends a visit too. The request stays allowed and can be opened again.
- No app supports it yet. Until one registers the address, the page says so.

## Alternatives Considered

- **A token that is simply the person's.** Rejected, since nobody could tell afterwards who did what.
- **Approval by a link in the email alone.** Rejected, since whoever can read the inbox could allow it.
- **A role that opens any account without asking.** Rejected: one stolen administrator session would read
  everyone's data.
- **Starting the visit from Auth without the app.** Rejected, since the app would receive a code it never
  asked for and could not check `state` or `nonce`.

## References

- [RFC 8693: OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693.html)
- [OpenID Connect Core §4: Initiating Login from a Third Party](https://openid.net/specs/openid-connect-core-1_0.html#ThirdPartyInitiatedLogin)
- [OpenID Connect Back-Channel Logout](https://openid.net/specs/openid-connect-backchannel-1_0.html)
