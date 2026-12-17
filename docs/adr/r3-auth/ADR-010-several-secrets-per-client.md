# ADR-010: Several Secrets per Client

## Status

**Accepted** - 2026-12-16

## Background

A client had one secret. Changing it stopped the app until the app got the new value, and
production and development had to share it, so a leak from a laptop meant changing production too.

## Decision

1. **Secrets are rows in `client_secrets`**, each with a name, and any of a client's secrets
   authenticates it. Registering a client creates its first one.
2. **One method of the engine checks them.** It compares every secret in constant time, refuses a
   client that has none, and is the only place a secret is compared.
3. **Each secret records when it was last used**, at most every five minutes, so revoking one is
   an informed choice and a busy client costs one write per interval. A failed write is logged and
   the request goes on.
4. **The last secret cannot be revoked.** The delete and the count of what is left are one
   statement, because D1 has no transactions.
5. **This server's own client uses its newest secret** when it signs people in to the account area.
6. **`clients.secret` stays but authenticates nothing.** The code running while the migration
   applies still reads it, and a rollback would too.

Adding a secret needs the ability to edit the client, and revoking one the ability to delete it.

## Alternatives

- **A second secret column** for the incoming value: it covers changing a secret but not having
  one per environment.
- **Expiry dates on secrets**: an app nobody is watching would stop on that date. The last use
  says when it is safe to revoke.

## Consequences

- Existing clients keep their secret, listed as "Default".
- Every token, revocation and introspection call reads one more table.
- Secrets are still stored in plaintext. Each is now a row of its own, so hashing them later
  changes one table and one method.
- A client registered, or a secret regenerated, by the previous version between the migration and
  the deploy is missing from `client_secrets`, so no client should be changed during a deploy.
- `clients.secret` can be dropped once no deployed version reads it.
