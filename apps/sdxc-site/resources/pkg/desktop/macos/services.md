---
title: Add entries to the Services menu
description: Add your own entries to the Services menu of every Mac app, and answer them from your server with the selection the other app sends.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Notifications and Siri
    order: 4
order: 51
lastUpdated: 2026-12-07
outcomes:
    - "How to declare Services menu entries and the selection each one takes"
    - "How to answer a run with a handler, and replace the selection with its text"
    - "How to share context through middleware and test a service without a Mac"
---

`@sdxc/desktop/macos/services` adds entries to the Services menu of every app, run on that app's
selection: text, web links or files selected in Finder. This guide builds two entries, "New Note
From Selection", which saves the selected text, and "Title Case", which writes its answer back over
the selection.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the catalog

`services.define()` names every entry after its key. `label` is the title in the menu, `sendTypes`
says what the selection must hold for the entry to show (`text`, `url` or `files`), and
`returnTypes: ["text"]` makes the handler's answer replace the selection:

```typescript {% title="app/service-menu/index.ts" %}
import * as services from "@sdxc/desktop/macos/services";

export default services.define({
	saveAsNote: { label: "New Note From Selection", sendTypes: ["text"] },
	titleCase: { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] },
	importFiles: { label: "Import Into Notes", sendTypes: ["files"] },
});
```

The same catalog is the config's `services`, which the build writes into the app's `Info.plist`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

import serviceset from "~/app/service-menu";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	services: serviceset,
});
```

macOS reads services from installed apps, so an entry shows once a signed build has run from
`/Applications`. The person may need to turn it on in **System Settings › Keyboard › Keyboard
Shortcuts › Services**.

## Write a handler

`services.createService()` binds a handler to one entry. Its `selection` is typed from `sendTypes`:
an entry with one send type always gets that field (`text`, `urls` or `files`), and one with several
gets whichever the selection held. Its `signal` aborts once a reply can no longer reach the other
app:

```typescript {% title="app/service-menu/title-case.ts" %}
import * as services from "@sdxc/desktop/macos/services";

import serviceset from "~/app/service-menu";

export default services.createService(serviceset.titleCase, ({ selection }) =>
	selection.text.replace(/\b\w/g, (letter) => letter.toUpperCase()),
);
```

An entry with `returnTypes` answers the replacement text, or a failed `Result` whose message the
other app shows. An entry without them answers nothing:

```typescript {% title="app/service-menu/save-as-note.ts" %}
import * as services from "@sdxc/desktop/macos/services";

import { addNote } from "~/app/models/notes";
import serviceset from "~/app/service-menu";

export default services.createService(
	serviceset.saveAsNote,
	async ({ selection, signal }) => {
		await addNote(selection.text, { signal });
	},
);
```

## Map handlers on a runner

`services.createServices(catalog)` creates the runner, and `map()` binds each entry to its handler;
mapping one twice is a type error. `listen({ signal })` answers every run until the signal aborts:

```typescript {% title="app/initializers/services.ts" %}
import * as services from "@sdxc/desktop/macos/services";

import serviceset from "~/app/service-menu";
import importFiles from "~/app/service-menu/import-files";
import saveAsNote from "~/app/service-menu/save-as-note";
import titleCase from "~/app/service-menu/title-case";

export const serviceRunner = services
	.createServices(serviceset)
	.map(serviceset.saveAsNote, saveAsNote)
	.map(serviceset.titleCase, titleCase)
	.map(serviceset.importFiles, importFiles);
```

```typescript {% title="app/initializers/desktop.ts" %}
import { serviceRunner } from "~/app/initializers/services";

export function listenToDesktop(): () => void {
	let controller = new AbortController();
	serviceRunner.listen({ signal: controller.signal });
	return () => controller.abort();
}
```

A run of an entry nothing is mapped to fails right away. Other `on("service")` listeners still see
every run, for logging or analytics.

## Share context through middleware

Middleware runs before every handler: it publishes values with `context.set`, wraps `next()`, or
ends the run early with its own outcome. Pass it to `createServices` to run before every entry, or
to `createService` to run for one:

```typescript {% title="app/service-menu/import-files.ts" %}
import type { ServiceMiddleware } from "@sdxc/desktop/macos/services";

import * as services from "@sdxc/desktop/macos/services";
import { failure } from "@sdxc/result";
import { createContextKey } from "remix/router";

import type { Library } from "~/app/models/library";

import { openLibrary } from "~/app/models/library";
import serviceset from "~/app/service-menu";

const LIBRARY = createContextKey<Library>();

function withLibrary(): ServiceMiddleware<{ key: typeof LIBRARY; value: Library }> {
	return async (context, next) => {
		let library = await openLibrary();
		if (library === null)
			return failure(new Error("Open Notes once to set up its library."));
		context.set(LIBRARY, library);
		return next();
	};
}

export default services.createService(serviceset.importFiles, {
	middleware: [withLibrary()],
	async handler({ selection, get, signal }) {
		for (let path of selection.files)
			await get(LIBRARY).importFile(path, { signal });
	},
});
```

To type what the runner's own middleware publishes in every handler, augment `ServiceTypes` once
with `ServiceRunnerContext<typeof serviceRunner>`.

## Failures

A run's outcome is a `Result<string | undefined, Error>`. These are the ways it fails:

| Cause                                 | What happens                                                 |
| ------------------------------------- | ------------------------------------------------------------ |
| The handler returns a failed `Result` | An entry with `returnTypes` shows the error in the other app |
| The handler throws                    | The thrown error fails the run the same way                  |
| Middleware returns a failed `Result`  | The run ends there, before the handler                       |
| No handler is mapped to the entry     | The run fails right away with a message naming the entry     |
| The host stops waiting                | `signal` aborts, and the reply is dropped                    |
| The runner's `listen` signal aborts   | Runs in flight abort and send no reply                       |

## Pattern: Shorten a link in any app

An entry that takes text or a URL and returns text works in a browser's address bar, a mail
message, or a chat field. The handler reads whichever field the selection held:

```typescript {% title="app/service-menu/shorten-link.ts" %}
import * as services from "@sdxc/desktop/macos/services";
import { failure, success } from "@sdxc/result";

import { shorten } from "~/app/models/links";
import serviceset from "~/app/service-menu";

export default services.createService(
	serviceset.shortenLink,
	async ({ selection, signal }) => {
		let target = selection.urls?.[0] ?? selection.text?.trim();
		if (target === undefined || !URL.canParse(target)) {
			return failure(new Error("Select a link to shorten."));
		}
		let link = await shorten(new URL(target), { signal });
		return success(link.href);
	},
);
```

```typescript {% title="app/service-menu/index.ts" %}
import * as services from "@sdxc/desktop/macos/services";

export default services.define({
	shortenLink: {
		label: "Shorten Link",
		sendTypes: ["text", "url"],
		returnTypes: ["text"],
	},
});
```

## Pattern: Test a service without a Mac

`invoke(definition, selection)` runs an entry through the runner's middleware and handler the way
the Services menu would:

```typescript {% title="app/service-menu/title-case.test.ts" %}
import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { serviceRunner } from "~/app/initializers/services";
import serviceset from "~/app/service-menu";

test("Title Case replaces the selection", async () => {
	let outcome = await serviceRunner.invoke(serviceset.titleCase, {
		text: "buy oat milk",
	});

	expect(isSuccess(outcome) && outcome.data).toBe("Buy Oat Milk");
});
```

## Where to go next

[Offer actions to Shortcuts and Siri](/pkg/desktop/guides/macos/intents) and
[System integration](/pkg/desktop/guides/system-integration).
