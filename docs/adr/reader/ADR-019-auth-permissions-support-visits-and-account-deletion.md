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

## Consequences

- A new AI tool needs the ability it exercises, and a new ability is out of reach of AI tools
  until a permission grants it.
- A permission must be registered in Auth with the same name before anyone can be asked for it.
- A call to a reader's object before their first sign-in fails instead of answering empty, except
  for the few methods that are asked about strangers.
