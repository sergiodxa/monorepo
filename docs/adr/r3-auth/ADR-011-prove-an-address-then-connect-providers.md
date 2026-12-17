# ADR-011: Prove an Address by Code, and Connect Providers from the Account

## Status

**Accepted** - 2026-12-16

## Background

[ADR-009](./ADR-009-trust-an-address-github-verified.md) refused a GitHub address that GitHub had not
verified, and an account nobody had proved that someone could already open. It also left no way to
connect a GitHub account with a different address.

## Context

- A refusal sends the person away to sign in by email, then back to GitHub, to prove what one code
  would have proved.
- Every address in doubt is one the person can be mailed at, so the proof is the same in both cases.
- Mailing a code on every attempt fills an inbox and leaves several codes for one step.
- People use more than one GitHub account, and the address of each is rarely the one they use here.

## Decision

**An address in doubt is proved with an emailed code, then the sign-in continues.** This covers an
address GitHub does not verify and an unproved account that already has a passkey or a connection.
The code leads to the account with that address, or to a new one, and no password is asked for. The
step reads the same whether or not an account exists.

**A browser has one working code at a time.** Another is mailed only once the last one expired or was
used up. Another browser gets its own, since a code only works where it was asked for.

**Providers are connected from the account, whatever their address.** A signed-in person connects and
disconnects accounts on their own page, and may connect several of the same provider. Connecting
passes the same guards as that page, again, when the provider's answer comes back.

**An account with an authenticator connects only from that page.** Signing in with GitHub by a matching
address still works and takes the second step, but adds no way in.

**A provider account belongs to one person here.** One that already signs in to someone else stays
theirs until they disconnect it, or an admin does it for them.

**An admin can disconnect a provider for someone, and cannot connect one.** It is for support, and the
person is told by email that it was done for them. Their sessions stay, since ending those is a
separate choice on the same page.

## Consequences

- After someone proves the address of an account another person opened, that person's passkey or
  connection remains until it is removed. The account pages list both.
- Disconnecting every account never locks a person out, since a code to their address always works.
- A provider added later needs an entry in `config/providers.ts` and its own start and callback.

## Alternatives Considered

- **Remove earlier passkeys and connections when the address is proved.** They may belong to the same
  person, who would lose them without asking.
- **Share one code between browsers.** A code typed in a browser that never asked for it is what a
  phishing page needs.
