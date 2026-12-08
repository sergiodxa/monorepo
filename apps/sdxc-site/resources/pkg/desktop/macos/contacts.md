---
title: Read the user's contacts
description: List, search and read the user's contacts as plain JSON, or let them pick one from the system contact picker.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Personal data and places
    order: 5
order: 23
lastUpdated: 2026-12-07
outcomes:
    - "How to declare contacts access and list or search contacts a page at a time"
    - "How to read only the fields a page shows, and a contact by its id"
    - "How to show the system contact picker and keep a cached list fresh"
---

`@sdxc/desktop/macos/contacts` reads the user's contacts as plain JSON a page can render: a page
at a time, by a search, by id, or from the system picker. This guide adds @-mentions to a notes
app: a search box that suggests people and a button that picks one from Contacts.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare contacts access

Declare `contacts` in the config's `permissions`. The first read shows the system prompt with
your reason, and after a refusal every call fails with `denied`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	permissions: { contacts: "Mention people in a note." },
});
```

## List contacts

`contacts.list(options)` answers contacts in the user's sort order, 50 at a time unless `limit`
says otherwise; `offset` skips ahead for the next page. `fields` reads only what you name, and every
contact carries its `id`:

```typescript {% title="app/http/controllers/people.tsx" %}
import * as contacts from "@sdxc/desktop/macos/contacts";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const PAGE_SIZE = 25;

export default createAction(routes.people, async ({ url }) => {
	let page = Number(url.searchParams.get("page") ?? "0");
	let people = await contacts.list({
		limit: PAGE_SIZE,
		offset: page * PAGE_SIZE,
		fields: ["name", "organization", "emails"],
	});
	if (isFailure(people)) return new Response(people.error.message, { status: 403 });
	return Response.json(people.data);
});
```

Without `fields`, a call reads every field except `image`, the thumbnail as a `data:` URL, which
you ask for by name. Text fields a contact leaves unset come back as empty strings, `birthday` is
`null` unless both the month and day are known, and each email, phone, URL and address carries a
stable `kind` to branch on (`home`, `work`, `mobile`, `custom`…) and a localized `label` to show.

`list({ ids })` answers only those contacts, in that order, skipping deleted ones; use it to render
the people a note already mentions.

## Search

`contacts.search(query, options)` matches part of a name, or with `by` a whole email address or a
phone number in any format. An empty query answers none:

```typescript {% title="app/http/controllers/mention-suggestions.ts" %}
import * as contacts from "@sdxc/desktop/macos/contacts";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.mentionSuggestions, async ({ url }) => {
	let query = url.searchParams.get("q") ?? "";
	let by: "email" | "name" = query.includes("@") ? "email" : "name";
	let found = await contacts.search(query, {
		by,
		limit: 8,
		fields: ["name", "image"],
	});
	if (isFailure(found)) return Response.json([]);
	return Response.json(found.data);
});
```

## Read one contact

`contacts.get(id, { fields })` reads one contact by the id an earlier call answered; ids stay
stable across launches. A deleted contact fails with `not-found`:

```typescript {% title="app/http/controllers/person.tsx" %}
import * as contacts from "@sdxc/desktop/macos/contacts";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.person, async ({ params }) => {
	let person = await contacts.get(params.id, {
		fields: ["name", "phones", "birthday"],
	});
	if (isFailure(person) && person.error.code === "not-found") {
		return new Response("This person is no longer in Contacts.", { status: 404 });
	}
	if (isFailure(person)) return new Response(person.error.message, { status: 403 });
	return Response.json(person.data);
});
```

## Let the user pick

`contacts.select(options)` shows the system contact picker on the window the user is working in and
answers the contact they pick, or `null` when they close it. Pass the request's signal, so the
picker closes when the page goes away:

```typescript {% title="app/http/controllers/note-mention.ts" %}
import * as contacts from "@sdxc/desktop/macos/contacts";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { appendMention } from "~/app/models/notes";
import routes from "~/routes/web";

export default createAction(routes.noteMention, async ({ params, request }) => {
	let picked = await contacts.select({ fields: ["name"], signal: request.signal });
	if (isFailure(picked)) return new Response(picked.error.message, { status: 409 });
	if (picked.data === null) return new Response(null, { status: 204 });
	await appendMention(params.id, picked.data.id, picked.data.name);
	return new Response(null, { status: 204 });
});
```

## Failures

| Code          | What it means for you                                         |
| ------------- | ------------------------------------------------------------- |
| `undeclared`  | The config's `permissions` leaves out `contacts`              |
| `denied`      | The user refused access; send them to System Settings         |
| `not-found`   | `get` named a contact that was deleted                        |
| `no-window`   | `select` ran with no window open to show the picker on        |
| `invalid`     | `limit` below 1                                               |
| `aborted`     | The signal given to `select` fired and the picker closed      |
| `unavailable` | The code runs outside the app, such as in a test or a browser |
| `failed`      | Contacts answered another error; show the message             |

## Pattern: A cached people list that refreshes itself

Keep the list in memory for fast suggestions, and drop it when the `contacts:change` event says the
user's contacts changed:

```typescript {% title="app/services/people-cache.ts" %}
import type { ContactWith } from "@sdxc/desktop/macos/contacts";
import type { Result } from "@sdxc/result";

import { on } from "@sdxc/desktop/macos";
import * as contacts from "@sdxc/desktop/macos/contacts";
import { isSuccess, success } from "@sdxc/result";

type Person = ContactWith<"name" | "emails">;

const CACHE: { people: Person[] | null } = { people: null };

on("contacts:change", () => {
	CACHE.people = null;
});

export async function people(): Promise<Result<Person[], Error>> {
	if (CACHE.people !== null) return success(CACHE.people);
	let all = await contacts.list({ limit: 5000, fields: ["name", "emails"] });
	if (isSuccess(all)) CACHE.people = all.data;
	return all;
}
```

## Pattern: Render the people a note mentions

A note stores contact ids; read them back in one call with `list({ ids })`, which keeps their order
and skips anyone deleted since:

```typescript {% title="app/services/mentions.ts" %}
import * as contacts from "@sdxc/desktop/macos/contacts";
import { isFailure } from "@sdxc/result";

export async function mentionedPeople(ids: string[]) {
	if (ids.length === 0) return [];
	let found = await contacts.list({ ids, fields: ["name", "image"] });
	if (isFailure(found)) return [];
	return found.data.map((person) => ({
		id: person.id,
		name: person.name,
		avatar: person.image,
	}));
}
```

## Where to go next

[Check and request permissions](/pkg/desktop/guides/macos/permissions) asks for contacts ahead of time, and
[Calendars and reminders](/pkg/desktop/guides/macos/calendar) turns a note into a reminder.
