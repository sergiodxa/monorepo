# ADR-019: Accept Auth's Permissions, Support Visits and Account Deletions

## Status

**Accepted** - 2026-12-17

## Background

Auth signs people in to Reader. It also lets a person connect an AI tool to an app, lets support
open an app as a person who agreed to it, and tells apps when an account is deleted. Reader had
its own `rdr_` tokens for AI tools ([ADR-006](./ADR-006-mcp-server.md)), no support access, and no
way to delete an account.

## Decision

1. **One permission list.** `app/policies/permissions.ts` names every permission and the abilities
   it grants, under the `library` group of the catalog. AI tools and support visits read the same
   list. A permission only narrows: the reader's tier still applies
   ([ADR-018](./ADR-018-authorization-through-a-policy.md)).
2. **AI tools sign in.** `/mcp` accepts an access token Auth issued for Reader's MCP address, next
   to the `rdr_` tokens, which work as before. A tool the token does not cover is absent from the
   list and refused when called. Each connected tool has the same daily calls a token has.
3. **A reader's object is empty until they sign in.** Auth signs people in to other apps too, so a
   valid token can name somebody who never used Reader. The object builds its schema in
   `ensureUser` instead of its constructor, so asking about a stranger, or about somebody who
   deleted their account, stores nothing.
4. **A support visit is a session that points at a row.** Auth signs the visitor in as the person,
   with who is acting and what was allowed. Reader keeps the visit in D1 (`support_visits`) and
   lets the visitor in only while that row is open, so ending it on either side ends it at the
   next request. It sits in D1 and not in the reader's object so that no visit opens anybody's
   storage by itself.
5. **Every route says what opens it to a visit.** `app/services/support/reach.ts` lists them all,
   and the router's last middleware refuses the rest, forms and frames included. A test fails on
   a route the map leaves out, which is closed in any case.
6. **Looking changes nothing.** A page a visitor opens skips what the reader's own visit does to
   their account: the stamp of their last visit, the synchronization behind the page, the click
   report that marks a post read, the billing check at sign-in and the appearance cookie.
7. **A deleted account is erased by a job and a row.** `POST /.well-known/security-events`
   verifies Auth's notice, writes a row in D1 (`account_deletions`), queues the erasure and
   answers 202. The erasure cancels the Polar subscription first and stops there if it cannot,
   then ends support visits, leaves every feed, empties the reader's object and deletes the
   billing rows. Each step can be repeated, so a failed run starts over: from the queue for half
   an hour, then from the daily cron until it finishes.
8. **The row outlives the erasure by an hour or more.** Cancelling makes Polar send a webhook that
   names the person, and deliveries are recorded. The next daily run erases once more and only
   then deletes the row.
9. **A person's details are changed at Auth.** The account menu and Settings link to Auth's own
   page with the way back to Reader. A visitor does not see the link.

## Consequences

- A new AI tool needs the ability it exercises, and a new ability is out of reach of AI tools
  until a permission grants it.
- Reader has no delete button of its own: deleting the account at Auth is the one way, and it
  deletes the account of every app. The Polar customer stays, as the record of what was paid.
- A permission must be registered in Auth with the same name before anyone can be asked for it.
- A visit that allows neither posts nor filters opens no page, and is turned away at sign-in.
- Reading Reader during a visit costs one D1 read per request. Nobody else pays for it.
- A call to a reader's object before their first sign-in fails instead of answering empty, except
  for the few methods that are asked about strangers.
