# ADR-009: Trust an Address GitHub Verified, Except to Add a Password

## Status

**Accepted** - 2026-12-16. [ADR-011](./ADR-011-prove-an-address-then-connect-providers.md) replaces the
two refusals below with an emailed code, and adds connecting a provider from the account.

## Background

[ADR-235](../ADR-235-grow-r3-auth-with-passkeys-and-email-codes.md) planned one account per verified
email, with GitHub linking to it only when GitHub reports the address as verified. Until now GitHub
never linked: an address that had an account was always refused.

## Context

- Someone who signed up by email could not use GitHub afterwards, even with the same address.
- A GitHub account with an unverified address created an account under it. Its real owner, signing in
  by email later, would have landed in an account someone else could also open.
- A password opens an account by its address alone, so adding one on a provider's word relies on that
  provider for longer than a single sign-in.

## Decision

**A verified GitHub address is trusted.** It signs in to the account with that address, connects
GitHub to it, marks the address as verified and tells the person by email. With no account yet, it
creates one.

**An address GitHub has not verified is refused**, for a new account too. The person signs in with an
emailed code instead.

**An unverified account that already has a connection or a passkey is left alone.** Whoever opened it
never proved the address, and would keep their way in. Its owner signs in by email first.

**Adding a password after a GitHub sign-in asks for an emailed code first.** A sign-in that was itself
made with an emailed code goes straight to the password.

## Consequences

- Whoever controls a person's GitHub account can reach their account here. The notice says when a
  connection is made, and an app can still require two-step sign-in.
- When GitHub's address list cannot be read, new people and first connections are refused until it
  can. People already connected sign in as before.
- A person cannot connect a GitHub account that uses a different address. That needs a control in
  their account, which does not exist yet.

## Alternatives Considered

- **Connect only from inside the account.** It proves both sides without trusting an address, but
  someone who signs up by email and later picks GitHub would still be refused.
- **Create unverified accounts and clear them when the address is proved.** It would delete passkeys
  and connections that may belong to the same person.
