# ADR-021: Change an Address, With an Undo From the Old One

## Status

**Accepted** - 2026-12-17

## Background

An account's address was fixed at sign-up. Someone losing an inbox, or who mistyped it, had to ask an
administrator. The address is also the strongest way in: it receives sign-in codes, so whoever
changes it takes the account.

## Context

- A code to the new address proves who is moving there. It says nothing about who owns the account.
- Asking the old address to approve would protect the owner, and would also block everyone whose
  reason for changing is that they lost that inbox.
- An attacker who changes the address can add a passkey or a password before the owner notices.
- Once an address is free, anyone who can read it could open a new account with it. The owner of a
  stolen account does exactly that when they try to sign in as usual.
- Apps know a person by `sub`, so an address can change without moving anything there.

## Decision

**A code sent to the new address makes the change; the old address can undo it for 7 days.** The
change works for someone who lost the old inbox, and the owner of one that still works has the last
word, without signing in.

**It needs a sign-in made minutes ago**, and the second step when the account has it on. A browser
left open is not enough to reach the page or to send its form.

**Undoing puts everyone out.** It ends every session, app sign-in and AI tool, and removes each
passkey, password, connected account and authenticator added since the person who made the change
signed in. What the account had before stays.

**An address nobody proved gets no link.** It may be a typo that belongs to a stranger, who would
receive a way into the account.

**The old address is held for those 7 days.** Nobody else signs up with it or moves to it, so the
undo always has an address to return to. Someone who tries is told about the link.

**Whether another account has an address is said only after its code was typed.** Before that the form
answers the same for every address.

**The first link wins.** Each change keeps its own link. Using one also ends the links of later
changes, and so does moving back to the address it would restore.

## Consequences

- Someone who reads the warning after 7 days has no link left. A longer window would keep the old
  address blocked for longer.
- The person who changed the address loses their ways in when the old inbox undoes it, even if both
  are the same person.
- `email_changes` stores old addresses for 7 days; the daily sweep deletes them.
- Apps show the new address the next time they read the person's details.
- The customer in the payment platform moves too. If that fails it is only logged, and invoices go to
  the old address until someone changes it there.

## Alternatives Considered

### Approval from both addresses

Rejected: it leaves out everyone who lost the old inbox, which is the main reason to change.

### A wait before the change

Rejected: the account would keep sending codes to an inbox its owner may no longer have.
