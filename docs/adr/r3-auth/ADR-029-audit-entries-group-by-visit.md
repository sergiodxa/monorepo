# ADR-029: Audit Entries Group by Visit

## Status

**Accepted** - 2026-12-22

## Background

The audit log ([ADR-028](./ADR-028-an-audit-log-that-never-blocks.md)) was a flat list. Somebody who
signed in and then edited their profile left two lines with nothing saying they belong together.

## Context

- The session id changes at every sign-in and names a live session, so it neither covers what happened
  before the sign-in nor belongs in a log.
- A session lasts 30 days, which is many visits.
- Writing to KV on every request to keep a visit alive would cost a write per page.

## Decision

**A visit has a random id in a cookie of its own**, stored as `visit_id` on each entry. The cookie lives
30 minutes and every request renews it through `@sdxc/rolling-cookie-middleware`, so half an hour
without a request ends the visit with nothing stored on the server.

**It starts with the first page somebody loads**, so a refused attempt is in the same visit as the
sign-in after it. Requests from servers are on no visit.

**A visit belongs to one person.** The cookie, which is signed, also holds who acted first. Somebody else
acting in the same browser begins another visit, and signing out ends it.

**The log shows a visit as one line that opens on its steps.** A visit with one entry, and whatever a
command or this server did, stays a line of its own. The list loads 50 visits at a
time as it is scrolled and goes on from the last visit shown, so new entries
repeat nothing. A filter
keeps every visit with a match and marks the entries that matched.

**The list reads at most 10 entries of a visit.** A longer one comes with its last 5, those that match
ahead of the others, and links to a page with all of them in order. Its totals still count everything.

## Consequences

- A refused attempt from another browser is not in the person's visit.
- A person's or an app's log also shows what else happened in those visits.
- The browser ends the visit, so somebody who edits their cookies can stretch their own or drop it.
- Entries recorded before this have no visit and stay lines of their own.

## Alternatives Considered

### Grouping by session id

Rejected: it changes at sign-in and lasts 30 days, so it splits one visit and joins many.

### Grouping by person and time when the page is shown

Rejected: two devices used at once would be mixed, and attempts before the sign-in name nobody.
