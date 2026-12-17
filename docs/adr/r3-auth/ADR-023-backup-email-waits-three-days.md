# ADR-023: A Backup Email Gets You Back In After Three Days

## Status

**Accepted** - 2026-12-17

## Background

Someone who lost their inbox, and had no passkey, password or connected account, had lost their account.

## Context

- Every other way back in goes through the main address.
- A second address that signs in would double the inboxes an attacker can go after.
- Backup inboxes tend to be old and rarely read, so they are the easier ones to take.
- Changing the main address already leaves the old one a 7-day undo link
  ([ADR-021](./ADR-021-change-address-with-an-undo.md)).

## Decision

**The backup email never signs anyone in.** Typing it at sign-in leads to recovery. No account can be
created with it, and it cannot be another account's main address or backup.

**Using it starts a 3-day wait.** A code proves the inbox. The main address is warned at once and every
day, with a link that stops it without signing in. Asking again does not move the date.

**After the wait, it becomes the main address.** A second code does it within 7 days. Everyone is signed
out, and the earlier address can undo it for 7 days like any other change.

**Two-step sign-in stays on.** Losing the authenticator too means its own reset, with its own wait.

**Adding or removing one takes what changing the main address takes**: a sign-in made minutes ago, and
the second step when it is on. The main address is told each time. Undoing a change of address removes a
backup added since.

## Consequences

- Someone who loses both the inbox and the authenticator waits twice.
- A person whose address is the backup of someone else's account cannot sign up with it until it is
  removed there. They proved that inbox when it was added.
- Whoever reads the backup inbox can ask again after being stopped. The stopped page says to remove it.

## Alternatives Considered

### A backup that signs in directly

Rejected: the weaker of two inboxes would decide how safe the account is.

### Naming the main address to start, and mailing its backup

Rejected: the page would have to say whether an address has an account, or stay silent when it does not.
Typing the backup tells only its own inbox.

### Waiting only when the main address does not answer

Rejected: no answer is exactly what a lost inbox and an unread warning have in common.
