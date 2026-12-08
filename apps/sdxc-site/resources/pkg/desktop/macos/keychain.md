---
title: Keep secrets in the keychain
description: Store tokens and passwords in the macOS keychain through an async localStorage, typed by a schema, behind Touch ID, or synced through iCloud Keychain.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 21
lastUpdated: 2026-12-07
outcomes:
    - "How to store, read and delete secrets with `keychain.createStorage()`"
    - "How to type each key's value with a Standard Schema and put Touch ID in front of every read"
    - "How to sync items through iCloud Keychain or share them with your other apps"
---

`@sdxc/desktop/macos/keychain` keeps secrets in the macOS keychain, which encrypts them and keeps
them to your app. `createStorage()` answers an async `localStorage` whose every item is a
generic-password entry under one service. This guide stores an API token for a notes app, then
types it with a schema and puts Touch ID in front of it.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Create a storage

`keychain.createStorage(options)` touches nothing until the first read or write, so create it at
module level. Items go under the app's bundle identifier unless `service` names another, and
`label` is the name Keychain Access shows for each one:

```typescript {% title="app/models/api-token.ts" %}
import * as keychain from "@sdxc/desktop/macos/keychain";

export const SECRETS = keychain.createStorage({ label: "Notes API token" });
```

## Write, read and delete

`set(key, value)` stores a string, replacing any value already there. `get(key)` answers the value,
or `null` when there is none, so a missing token is a value rather than a failure:

```typescript {% title="app/http/controllers/connect.ts" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { SECRETS } from "~/app/models/api-token";
import routes from "~/routes/web";

export default createAction(routes.connect, async ({ request }) => {
	let form = await request.formData();
	let token = String(form.get("token") ?? "");
	let saved = await SECRETS.set("api-token", token);
	if (isFailure(saved)) return new Response(saved.error.message, { status: 500 });
	return new Response(null, { status: 204 });
});
```

`has(key)` answers whether an item exists without reading the secret or prompting, `delete(key)`
removes one (deleting an empty key succeeds), `keys()` lists every key the service holds, sorted,
and `clear()` deletes them all:

```typescript {% title="app/http/controllers/disconnect.ts" %}
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import { SECRETS } from "~/app/models/api-token";
import routes from "~/routes/web";

export default createAction(routes.disconnect, async () => {
	let present = await SECRETS.has("api-token");
	if (isSuccess(present) && present.data) await SECRETS.delete("api-token");
	return Response.json({ connected: false });
});
```

## Type values with a schema

A `schema` with one Standard Schema per key (remix/data-schema, Zod, Valibot, ArkType) stores each
value as JSON and checks it on every write and read. A value that fails answers `invalid` instead of
reaching your code, and a key the schema leaves out is refused the same way:

```typescript {% title="app/models/session.ts" %}
import * as keychain from "@sdxc/desktop/macos/keychain";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";

const SESSIONS = keychain.createStorage({
	label: "Notes session",
	schema: {
		session: s.object({ token: s.string(), expires: s.number() }),
	},
});

export async function currentSession() {
	let session = await SESSIONS.get("session");
	if (isFailure(session) || session.data === null) return null;
	if (session.data.expires < Date.now()) return null;
	return session.data;
}

export async function saveSession(token: string) {
	return SESSIONS.set("session", { token, expires: Date.now() + 3_600_000 });
}
```

With a schema, `keys()` and `clear()` cover only the declared keys, so items another storage keeps
under the same service stay.

## Ask for Touch ID on every read

`auth: { reason, maxAge }` makes every `get` confirm the user with Touch ID, Optic ID or the account
password first. `reason` is the rest of "<App> is trying to", and `maxAge` lets later reads within
that many milliseconds skip the prompt. Writes, `has`, `keys` and `delete` never prompt:

```typescript {% title="app/models/private-note.ts" %}
import * as keychain from "@sdxc/desktop/macos/keychain";

export const PRIVATE = keychain.createStorage({
	label: "Notes private note",
	auth: { reason: "show your private note", maxAge: 5 * 60_000 },
});
```

Every storage of one service shares the pass, so two storages over the same service prompt once.
A dismissed prompt fails the read with `cancelled`.

## Sync and share

`sync: true` keeps the items in iCloud Keychain on the user's other Macs. `group` files them in an
access group that every app of your team declaring it shares; declare the group in the config's
`keychainGroups`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	keychainGroups: ["com.example.shared"],
});
```

```typescript {% title="app/models/shared-account.ts" %}
import * as keychain from "@sdxc/desktop/macos/keychain";

export const ACCOUNT = keychain.createStorage({
	service: "com.example.account",
	group: "com.example.shared",
	sync: true,
});
```

Both need an app signed with a provisioning profile that grants them (see
[Ship your app](/pkg/desktop/guides/ship-your-app)); any other signature fails with `unsupported`.

## Failures

| Code          | What it means for you                                                           |
| ------------- | ------------------------------------------------------------------------------- |
| `denied`      | The user or macOS refused access to the keychain item                           |
| `cancelled`   | The user dismissed a storage's `auth` prompt                                    |
| `locked`      | The storage's `auth` check found the sensor locked; ask the user to try again   |
| `invalid`     | A value failed its schema, the key is not in the schema, or JSON cannot hold it |
| `unsupported` | `sync` or `group` on an app without a provisioning profile granting them        |
| `unavailable` | The code runs outside the app, such as in a test or a browser                   |
| `bridge`      | The call never reached the host or its answer was unreadable                    |
| `failed`      | The keychain answered another error; show the message                           |

## Pattern: A signing secret made on first launch

A session cookie needs a secret that survives a relaunch and that page scripts cannot read. Make it
once, keep it in the keychain, and fall back to a fresh one where there is no keychain:

```typescript {% title="app/models/session-secret.ts" %}
import * as keychain from "@sdxc/desktop/macos/keychain";
import { isFailure } from "@sdxc/result";

const SECRETS = keychain.createStorage({ label: "Notes session secret" });

function createSecret(): string {
	let bytes = crypto.getRandomValues(new Uint8Array(32));
	return btoa(String.fromCharCode(...bytes));
}

export async function loadSessionSecret(): Promise<string> {
	let stored = await SECRETS.get("session-secret");
	if (isFailure(stored)) return createSecret();
	if (stored.data !== null) return stored.data;
	let secret = createSecret();
	await SECRETS.set("session-secret", secret);
	return secret;
}
```

## Pattern: A private note behind Touch ID

Read the note through a storage with `auth`, and answer the page by why the read failed: a dismissed
prompt goes home, anything else says what happened:

```typescript {% title="app/http/controllers/private-note.tsx" %}
import * as keychain from "@sdxc/desktop/macos/keychain";
import { isFailure } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createController } from "remix/router";

import routes from "~/routes/web";

const PRIVATE = keychain.createStorage({
	label: "Notes private note",
	auth: { reason: "show your private note", maxAge: 5 * 60_000 },
});

export default createController(routes.privateNote, {
	actions: {
		async index() {
			let note = await PRIVATE.get("note");
			if (isFailure(note) && note.error.code === "cancelled") {
				return createRedirectResponse(routes.home.href());
			}
			if (isFailure(note))
				return new Response(note.error.message, { status: 403 });
			return Response.json({ note: note.data ?? "" });
		},
		async action({ request }) {
			let form = await request.formData();
			let text = String(form.get("note") ?? "").trim();
			let saved =
				text === ""
					? await PRIVATE.delete("note")
					: await PRIVATE.set("note", text);
			if (isFailure(saved))
				return new Response(saved.error.message, { status: 500 });
			return createRedirectResponse(routes.privateNote.index.href());
		},
	},
});
```

## Where to go next

[Confirm the user with Touch ID](/pkg/desktop/guides/macos/auth) guards whole routes, and
[Store data](/pkg/desktop/guides/store-data) covers the records that belong in SQLite instead.
