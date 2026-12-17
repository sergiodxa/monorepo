# ADR-026: Apps Link to a Person's Account With a Plain URL

## Status

**Accepted** - 2026-12-17

## Background

People change their name, picture and password on this server, and had to know its address to get there.
The payment platform solves the same need with a customer portal that apps open for a person.

## Context

- The payment platform's people have no session there, so an app asks for a one-time URL that signs them
  in. People here already have a session, or can sign in.
- OpenID Connect has nothing for this. Keycloak's account page takes the app and a return address in the
  query, which is the closest to a convention.

## Decision

**`GET /portal` is the link**, with the page to open, the app's client ID and where to come back to. It
needs no request first and holds no secret.

**The way back is offered only to an origin the app signs people in at.** It shows on every account page
for an hour. A refused one is left out and the page still opens.

**Someone signed out signs in on the way** and lands on the page the app named.

## Consequences

- An app can write the link in its HTML, and can send it by email.
- The names in `page` are public. A page can move, but its name has to keep working.
- Someone signed in here as another person than in the app sees that other account. The page shows whose
  it is.

## Alternatives Considered

### A URL an app asks for, which signs the person in

Rejected: whoever held it could take the account over, and people here can already sign in.

### Linking to the account pages directly

Rejected: there would be no way back, and their addresses could not change.
