# ADR-016: Count Sign-ins by Day for the Dashboard

## Status

**Accepted** - 2026-12-17

## Background

The admin dashboard showed three numbers: clients, users and active sessions. It could not say whether
people were joining, how they sign in, or whether someone was guessing passwords. New users and the
people of each app can be counted from rows that are already kept. Sign-ins cannot: a session is
deleted when it ends, and a refused sign-in never opens one.

## Decision

1. **`sign_in_days` keeps one row per UTC day and way in**, with how many sign-ins were accepted and
   refused. It holds no person, address or app.
2. **A sign-in counts once, by the first thing proved.** A second step or an email proved on the way
   belongs to the same sign-in. A wrong two-step code counts as a refusal of its own.
3. **Counting is one upsert**, so simultaneous sign-ins all count, and a failure to count is logged
   without stopping the sign-in.
4. **Days before the first one counted are shown as unknown**, hatched, and the page says when counting
   began.
5. **"Needs attention" lists only what someone can act on**: a two-step reset that is waiting, a passkey
   that was turned off, an authenticator locked by wrong codes, and a secret unused for 90 days whose
   app has used another one since.

## Alternatives

- **Workers Analytics Engine**: nothing to migrate, but reading it takes an account API token, and
  local development has no data to show.
- **An event row per sign-in**: answers more questions, and turns the database into a log of when each
  person signs in.

## Consequences

- Each completed or refused sign-in writes one more row to D1.
- There is no history from before this was deployed, and none per person or app.
- A new way to sign in needs its name added to the table's methods and to the page's copy.
