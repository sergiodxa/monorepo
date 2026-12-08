---
title: Offer actions to Shortcuts and Siri
description: Declare App Intents that Shortcuts, Siri and Spotlight run, and answer each run from your server with a typed handler.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Notifications and Siri
    order: 4
order: 50
lastUpdated: 2026-12-07
outcomes:
    - "How to declare intents, their parameters and their Siri phrases"
    - "How to answer a run with a handler, middleware and a runner"
    - "How to run an intent from a test or from the app itself"
---

`@sdxc/desktop/macos/intents` turns a catalog of actions into App Intents: each becomes an action
in Shortcuts, and one with `phrases` also becomes an App Shortcut that Siri and Spotlight run. This
guide builds an "Add Note" action that saves the text it receives and tells Siri what it did.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the catalog

`intents.define()` names every intent after its key and keeps its literal types, so a handler reads
typed parameters. Parameter types are `string`, `number`, `integer`, `boolean` and `date`, which
arrives as an ISO 8601 string:

```typescript {% title="app/intents/index.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";

export default intents.define({
	addNote: {
		title: "Add Note",
		description: "Saves the text as the newest note.",
		parameters: {
			text: { title: "Text", type: "string" },
			pinned: { title: "Pin it", type: "boolean", optional: true },
		},
		phrases: ["Add a note in {app}"],
		symbol: "note.text.badge.plus",
	},
	countNotes: {
		title: "Count Notes",
		phrases: ["How many notes are in {app}"],
		symbol: "number",
	},
});
```

Each phrase names the app as `{app}`, and an app has ten App Shortcuts at most. An `optional`
parameter arrives as `null` when left empty, and `opensApp: true` brings the app forward when the
intent runs. `symbol` takes only SF Symbol names macOS renders, and the types check it.

The same catalog is the config's `intents`, which the build turns into the metadata Shortcuts reads:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

import intentset from "~/app/intents";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	intents: intentset,
});
```

The build extracts that metadata with Xcode's own tools, so an app with `intents` needs Xcode
installed. Shortcuts lists the actions once a signed build has launched from `/Applications`.

## Write a handler

`intents.createIntent()` binds a handler to one intent. It receives `params`, typed from the spec,
and a `signal` that aborts at the host's deadline. The text it returns is what Siri says and what
Shortcuts passes to the next action; a failed `Result` is the error Shortcuts shows:

```typescript {% title="app/intents/add-note.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";
import { failure } from "@sdxc/result";

import intentset from "~/app/intents";
import { addNote } from "~/app/models/notes";

export default intents.createIntent(intentset.addNote, async ({ params, signal }) => {
	let text = params.text.trim();
	if (text === "") return failure(new Error("The note is empty."));
	await addNote(text, { pinned: params.pinned ?? false, signal });
	return "Added the note.";
});
```

A handler may also return nothing, which ends the run with no reply text.

## Map handlers on a runner

`intents.createIntents(catalog)` creates the runner; `map()` binds each intent to its handler, and
mapping one twice is a type error. `listen({ signal })` answers every run until the signal aborts,
which also aborts the runs in flight:

```typescript {% title="app/initializers/intents.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";

import intentset from "~/app/intents";
import addNote from "~/app/intents/add-note";
import countNotes from "~/app/intents/count-notes";

export const intentRunner = intents
	.createIntents(intentset)
	.map(intentset.addNote, addNote)
	.map(intentset.countNotes, countNotes);
```

```typescript {% title="app/initializers/desktop.ts" %}
import { intentRunner } from "~/app/initializers/intents";

export function listenToDesktop(): () => void {
	let controller = new AbortController();
	intentRunner.listen({ signal: controller.signal });
	return () => controller.abort();
}
```

A run of an intent nothing is mapped to fails right away. A run the runner stopped listening to
gets no reply.

## Share context through middleware

Middleware runs before every handler. It publishes values with `context.set` under a
`createContextKey` key, wraps `next()`, or ends the run early with its own outcome. Pass it to
`createIntents` to run before every intent, or to `createIntent` to run for one:

```typescript {% title="app/initializers/intents.ts" %}
import type { IntentMiddleware } from "@sdxc/desktop/macos/intents";

import * as intents from "@sdxc/desktop/macos/intents";
import { failure } from "@sdxc/result";
import { createContextKey } from "remix/router";

import intentset from "~/app/intents";
import type { Vault } from "~/app/models/vault";

import { openVault } from "~/app/models/vault";

export const VAULT = createContextKey<Vault>();

function unlocked(): IntentMiddleware<{ key: typeof VAULT; value: Vault }> {
	return async (context, next) => {
		let vault = await openVault();
		if (vault === null)
			return failure(new Error("Unlock the vault in the app first."));
		context.set(VAULT, vault);
		return next();
	};
}

export const intentRunner = intents.createIntents(intentset, {
	middleware: [unlocked()],
});
```

Augment `IntentTypes` once, and every handler reads what the runner's middleware publishes, typed:

```typescript {% title="app/intents/types.ts" %}
import type { IntentRunnerContext } from "@sdxc/desktop/macos/intents";

import type { intentRunner } from "~/app/initializers/intents";

declare module "@sdxc/desktop/macos/intents" {
	interface IntentTypes {
		context: IntentRunnerContext<typeof intentRunner>;
	}
}
```

```typescript {% title="app/intents/count-notes.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";

import { VAULT } from "~/app/initializers/intents";
import intentset from "~/app/intents";

export default intents.createIntent(intentset.countNotes, async ({ get }) => {
	let count = await get(VAULT).countNotes();
	return `You have ${count} notes.`;
});
```

## Run an intent yourself

`invoke(definition, params)` runs an intent through the runner's middleware and handler the way a
Shortcuts run would, and answers its outcome. Tests use it, and so can a route that offers the same
action on a page:

```typescript {% title="app/http/controllers/quick-add.ts" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { intentRunner } from "~/app/initializers/intents";
import intentset from "~/app/intents";
import routes from "~/routes/web";

export default createAction(routes.quickAdd, async (ctx) => {
	let form = await ctx.request.formData();
	let outcome = await intentRunner.invoke(
		intentset.addNote,
		{ text: String(form.get("text") ?? ""), pinned: null },
		{ signal: ctx.request.signal },
	);
	if (isFailure(outcome))
		return new Response(outcome.error.message, { status: 422 });
	return new Response(outcome.data ?? "Done.");
});
```

## Failures

A run's outcome is a `Result<string | undefined, Error>`. These are the ways it fails:

| Cause                                 | What happens                                              |
| ------------------------------------- | --------------------------------------------------------- |
| The handler returns a failed `Result` | Shortcuts shows its error message, and Siri reads it      |
| The handler throws                    | The thrown error fails the run the same way               |
| Middleware returns a failed `Result`  | The run ends there, before the handler                    |
| No handler is mapped to the intent    | The run fails right away with a message naming the intent |
| The host's deadline passes            | `signal` aborts, and Shortcuts reports the run failed     |
| The runner's `listen` signal aborts   | Runs in flight abort and send no reply                    |

## Pattern: Append to today's note from Siri

An intent with an optional date lets one action write to today or to any day a Shortcut picks. The
handler validates the date, so a bad one fails with a message Siri reads out:

```typescript {% title="app/intents/append-to-day.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";
import { failure } from "@sdxc/result";

import intentset from "~/app/intents";
import { appendToDay } from "~/app/models/journal";

export default intents.createIntent(
	intentset.appendToDay,
	async ({ params, signal }) => {
		let day = params.day === null ? new Date() : new Date(params.day);
		if (Number.isNaN(day.getTime()))
			return failure(new Error("That date is not valid."));
		let line = params.line.trim();
		if (line === "") return failure(new Error("Say what to add."));
		let entry = await appendToDay(day, line, { signal });
		let when = day.toLocaleDateString("en", {
			weekday: "long",
			month: "long",
			day: "numeric",
		});
		return `Added to ${when}. It has ${entry.lines} lines now.`;
	},
);
```

```typescript {% title="app/intents/index.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";

export default intents.define({
	appendToDay: {
		title: "Append to Journal",
		parameters: {
			line: { title: "Line", type: "string" },
			day: { title: "Day", type: "date", optional: true },
		},
		phrases: ["Add to my journal in {app}"],
		symbol: "book",
	},
});
```

## Pattern: Test an intent's answer

`invoke()` runs the handler with the runner's middleware, so a test checks the text Siri would say
without a Mac:

```typescript {% title="app/intents/add-note.test.ts" %}
import { isFailure, isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { intentRunner } from "~/app/initializers/intents";
import intentset from "~/app/intents";

test("Add Note answers what Siri says", async () => {
	let outcome = await intentRunner.invoke(intentset.addNote, {
		text: "Milk",
		pinned: null,
	});

	expect(isSuccess(outcome) && outcome.data).toBe("Added the note.");
});

test("Add Note refuses an empty note", async () => {
	let outcome = await intentRunner.invoke(intentset.addNote, {
		text: " ",
		pinned: null,
	});

	expect(isFailure(outcome) && outcome.error.message).toBe("The note is empty.");
});
```

## Where to go next

[Add a Services menu entry](/pkg/desktop/guides/macos/services), [Handoff](/pkg/desktop/guides/macos/handoff),
[Spotlight](/pkg/desktop/guides/macos/spotlight) and [System integration](/pkg/desktop/guides/system-integration).
