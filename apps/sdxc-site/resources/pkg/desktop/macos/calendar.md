---
title: Calendars and reminders
description: Read, add, change and remove the user's calendar events and reminders through EventKit, with dates as JavaScript Date objects.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Personal data and places
    order: 5
order: 24
lastUpdated: 2026-12-07
outcomes:
    - "How to declare calendar and reminders access and list the user's calendars"
    - "How to read events in a date range and add, change or remove one"
    - "How to add reminders, complete them, and read the open or completed ones"
---

`@sdxc/desktop/macos/calendar` reaches the user's calendars and reminders lists through EventKit.
`list()` names them, and `events(id)` or `reminders(id)` opens one to read, add, change and remove
its items. This guide gives a notes app an agenda for today and a "Remind me" button on each note.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare access

Declare `calendars`, `reminders` or both in the config's `permissions`. Each kind asks the user on
its first use, and a call on a kind the config leaves out fails with `undeclared`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	permissions: {
		calendars: "Show today's meetings beside your notes.",
		reminders: "Turn a note into a reminder.",
	},
});
```

## List calendars and reminders lists

`calendar.list({ type })` answers every calendar of the declared kinds, or only `"events"` or
`"reminders"`. Each has an `id`, `title`, `color` (`#rrggbb`), whether the app may change it
(`writable`; subscribed and birthday calendars are read-only) and whether it is the user's default:

```typescript {% title="app/http/controllers/calendars.ts" %}
import * as calendar from "@sdxc/desktop/macos/calendar";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.calendars, async () => {
	let all = await calendar.list({ type: "events" });
	if (isFailure(all)) return new Response(all.error.message, { status: 403 });
	return Response.json(all.data.filter((info) => info.writable));
});
```

## Read events

`calendar.events(id)` opens one event calendar, or the user's default without an id. Opening costs
nothing; a wrong id fails each call with `not-found`. `list({ from, to, signal })` answers the events
overlapping the range, earliest first, with `start` and `end` as `Date`s:

```typescript {% title="app/http/controllers/agenda.tsx" %}
import * as calendar from "@sdxc/desktop/macos/calendar";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.agenda, async ({ request }) => {
	let from = new Date();
	from.setHours(0, 0, 0, 0);
	let to = new Date(from);
	to.setDate(to.getDate() + 1);
	let today = await calendar.events().list({ from, to, signal: request.signal });
	if (isFailure(today)) return new Response(today.error.message, { status: 403 });
	return Response.json(
		today.data.map((event) => ({
			title: event.title,
			start: event.start.toISOString(),
			allDay: event.allDay,
			location: event.location,
		})),
	);
});
```

Dates go in as a `Date`, an ISO 8601 string, or a `YYYY-MM-DD` day. An all-day event starts at
local midnight of its first day. Every occurrence of a recurring event shares one `id` and changes
as a whole series.

## Add, change and remove events

`add(event)` saves an event and answers it as stored, with its id. `alert` takes a duration such as
`"15 minutes"` or milliseconds before `start`. `update(id, changes)` applies only the fields you
pass, `null` clears an optional one, and `remove(id)` deletes it:

```typescript {% title="app/services/focus-time.ts" %}
import * as calendar from "@sdxc/desktop/macos/calendar";
import { isFailure } from "@sdxc/result";

export async function blockFocusTime(calendarId: string, start: Date) {
	let work = calendar.events(calendarId);
	let end = new Date(start.getTime() + 2 * 3_600_000);
	let added = await work.add({
		title: "Focus time",
		start,
		end,
		alert: "10 minutes",
	});
	if (isFailure(added)) return added;
	return work.update(added.data.id, {
		notes: "Notifications off.",
		location: null,
	});
}

export async function cancelFocusTime(calendarId: string, eventId: string) {
	return calendar.events(calendarId).remove(eventId);
}
```

A change to a read-only calendar fails with `read-only`.

## Work with reminders

`calendar.reminders(id)` opens a reminders list, or the default one. `add(reminder)` saves one; a
`YYYY-MM-DD` `due` or `allDay: true` saves only its day. `priority` is `high`, `medium`, `low` or
`none`, and an `alert` needs a `due`. `complete(id)` ticks it as the Reminders app does:

```typescript {% title="app/http/controllers/note-remind.ts" %}
import * as calendar from "@sdxc/desktop/macos/calendar";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { findNote } from "~/app/models/notes";
import routes from "~/routes/web";

export default createAction(routes.noteRemind, async ({ params }) => {
	let note = await findNote(params.id);
	let due = new Date();
	due.setDate(due.getDate() + 1);
	due.setHours(9, 0, 0, 0);
	let added = await calendar.reminders().add({
		title: note.title,
		notes: note.body,
		due,
		priority: "medium",
		alert: 0,
	});
	if (isFailure(added)) return new Response(added.error.message, { status: 403 });
	return Response.json({ reminder: added.data.id });
});
```

`list(query)` answers the open reminders, soonest due first; `from` and `to` narrow them by due
date. With `completed: true` it answers completed ones instead, and the range reads completion
dates. `update(id, changes)` and `remove(id)` work as they do for events:

```typescript {% title="app/services/done-this-week.ts" %}
import * as calendar from "@sdxc/desktop/macos/calendar";
import { isSuccess } from "@sdxc/result";

export async function doneThisWeek(signal: AbortSignal): Promise<string[]> {
	let from = new Date(Date.now() - 7 * 86_400_000);
	let done = await calendar.reminders().list({ completed: true, from, signal });
	return isSuccess(done) ? done.data.map((reminder) => reminder.title) : [];
}
```

## Failures

| Code          | What it means for you                                                       |
| ------------- | --------------------------------------------------------------------------- |
| `undeclared`  | The config's `permissions` leaves out `calendars` or `reminders`            |
| `denied`      | The user refused access to that kind; send them to System Settings          |
| `not-found`   | The calendar, list, event or reminder is gone, or the id is of another kind |
| `read-only`   | The calendar or list takes no changes, such as a subscribed calendar        |
| `invalid`     | A date or field EventKit cannot read                                        |
| `aborted`     | The signal given to `list` fired                                            |
| `unavailable` | The code runs outside the app, such as in a test or a browser               |
| `failed`      | EventKit answered another error; show the message                           |

## Pattern: Today's agenda across every calendar

`events(id).list` reads one calendar, so read every event calendar in parallel and merge them into
one agenda, earliest first:

```typescript {% title="app/services/agenda.ts" %}
import type { CalendarEvent } from "@sdxc/desktop/macos/calendar";

import * as calendar from "@sdxc/desktop/macos/calendar";
import { isFailure, isSuccess } from "@sdxc/result";

export async function agenda(
	day: Date,
	signal: AbortSignal,
): Promise<CalendarEvent[]> {
	let from = new Date(day);
	from.setHours(0, 0, 0, 0);
	let to = new Date(from);
	to.setDate(to.getDate() + 1);
	let calendars = await calendar.list({ type: "events" });
	if (isFailure(calendars)) return [];
	let lists = await Promise.all(
		calendars.data.map((info) =>
			calendar.events(info.id).list({ from, to, signal }),
		),
	);
	return lists
		.flatMap((list) => (isSuccess(list) ? list.data : []))
		.sort((a, b) => a.start.getTime() - b.start.getTime());
}
```

## Pattern: A checklist note synced with Reminders

Mirror a note's checklist into a reminders list: add the new items, complete the ticked ones, and
keep each reminder id on its item:

```typescript {% title="app/services/checklist-sync.ts" %}
import * as calendar from "@sdxc/desktop/macos/calendar";
import { isSuccess } from "@sdxc/result";

interface ChecklistItem {
	text: string;
	done: boolean;
	reminderId: string | null;
}

export async function syncChecklist(
	listId: string,
	items: ChecklistItem[],
): Promise<ChecklistItem[]> {
	let list = calendar.reminders(listId);
	let synced: ChecklistItem[] = [];
	for (let item of items) {
		if (item.reminderId === null) {
			let added = await list.add({ title: item.text });
			let reminderId = isSuccess(added) ? added.data.id : null;
			if (reminderId !== null && item.done) await list.complete(reminderId);
			synced.push({ ...item, reminderId });
		} else {
			let updated = await list.update(item.reminderId, {
				title: item.text,
				completed: item.done,
			});
			synced.push(isSuccess(updated) ? item : { ...item, reminderId: null });
		}
	}
	return synced;
}
```

An item whose reminder was deleted in Reminders fails `update` with `not-found`, so it loses its id
and the next sync adds it again.

## Where to go next

[Check and request permissions](/pkg/desktop/guides/macos/permissions) asks for access ahead of time, and
[Read the user's contacts](/pkg/desktop/guides/macos/contacts) adds people to a note.
