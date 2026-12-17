# ADR-039: Accept Auth's Permissions, Support Visits and Account Deletions

## Status

**Accepted** - 2026-12-17

## Background

Auth signs people in to Uptime. It also lets a person connect an AI tool to an app, lets support
open an app as a person who agreed to it, and tells apps when an account is deleted. Uptime is the
first app to use the three. An AI tool and a support visitor both act for somebody else, within
limits that person chose, so both need the same list of what can be allowed.

## Decision

1. **One permission list.** `app/policies/permissions.ts` names every permission and the abilities
   it grants. AI tools and support visits read the same list. A permission only narrows: the caller
   still needs the role the person holds on the team. Signing in to Uptime itself shows no
   permissions and has none of these limits.
2. **AI tools sign in.** `/mcp` accepts an access token Auth issued for Uptime's MCP address, next
   to the API keys it already took. A tool the token does not cover is absent from the list and
   refused when called.
3. **A support visit is its own session.** It is stored in `support_visits`, ends at the time Auth
   set, and ends at once when either side ends it. Every page states who is using Uptime as whom.
   Routes are closed to a visit unless `app/services/support/reach.ts` opens them to a permission,
   and a test fails when a new route is missing from that file. Account, API key and billing pages
   stay closed to every visit.
4. **A deleted account is queued, then swept.** `POST /.well-known/security-events` verifies the
   signature, issuer and audience of the notice, and answers 202 once the account is in
   `account_deletions`. The daily sweep that already handles deletions asked for inside Uptime
   erases it, so a failed step is tried again the next day. A team the person has alone is deleted
   with them.
5. **A team with other members is held.** When Auth deletes the owner of a team other people use,
   the sweep leaves the whole account in place, logs `accounts.purge_held` and tries again daily.
   Nobody in that team was warned, so what happens to it is still to be decided.

## Consequences

- A new page or endpoint needs a line in `reach.ts` before a support visitor can open it.
- A new ability is out of reach of AI tools and support until a permission grants it.
- A permission must be registered in Auth with the same name before anyone can be asked for it.
- The sweep needs billing to answer before it erases anything, since a subscription must be
  canceled first. With billing unreachable the account stays queued.
- Polar keeps its own customer record. Uptime cancels the subscription and deletes its own data.
- Held accounts need an owner's decision; until then the person's Uptime data remains stored.
