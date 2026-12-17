# ADR-025: People See an Account Number, Never Their ID

## Status

**Accepted** - 2026-12-17

## Background

The profile showed the account's UUID, so someone asking for help could say which account is theirs. It
is 36 characters, hard to read out, and it is what apps receive as `sub`.

## Decision

**The profile shows a 10-digit account number**, such as `094-171-9670`. The UUID appears only in the
admin area, beside the number.

**The number is computed from the UUID and stored nowhere.** It is the first 8 bytes of the UUID's
SHA-256, as a number, modulo 10^10. A test pins it, because people write theirs down.

**Administrators can search by it**, with or without the dashes. The search reads every id and compares,
which costs what the search by name already does.

## Consequences

- There is no column, no migration, and nothing to fill in for accounts that already exist.
- Two accounts can share a number: about a 1 in 200 chance once there are 10,000 accounts. The search
  then lists both. It finds a person, and never proves who they are.
- Anyone who knows a UUID can work out its number, so the number is not a secret.

## Alternatives Considered

### A random number in its own column

Rejected: it is unique, but it needs a migration, a backfill, and an answer for accounts created between
the migration and the deploy.
