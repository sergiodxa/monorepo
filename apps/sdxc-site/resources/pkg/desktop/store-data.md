---
title: Store data
description: Keep records in SQLite through remix/data-table, secrets in the keychain, and put a Touch ID check in front of the private pages, then test the real SQL without the app.
section:
    title: Desktop apps
    order: 4.8
order: 6
lastUpdated: 2026-12-06
outcomes:
    - "How to open and migrate a SQLite database with `remix/data-table` inside the app"
    - "Where a secret belongs, and how to put Touch ID in front of a page"
    - "How to test queries and migrations against in-memory SQLite"
---

The app's data belongs on the Mac: records in a SQLite file in the app's Application Support
folder, secrets in the login keychain, and Touch ID in front of anything private. This guide moves
Notes from memory into SQLite and adds a private note only the owner of the fingerprint can read.

```bash
npm add @sdxc/desktop @sdxc/result remix
```

## Open the database

`createSqliteDatabaseAdapter(name)` is a `remix/data-table` driver for the database `name`, kept at
`~/Library/Application Support/<identifier>/Databases/<name>.sqlite`. The server bundle runs in
WebKit and reads no files, so the migrations ship in the bundle as SQL:

```typescript {% title="database/migrations.ts" %}
import type { MigrationDescriptor } from "remix/data-table";

export const MIGRATIONS: MigrationDescriptor[] = [
	{
		id: "20261206000000",
		name: "create_notes",
		up: "create table notes (id integer primary key autoincrement, body text not null);",
		down: "drop table notes;",
	},
];
```

```typescript {% title="app/initializers/database.ts" %}
import { createSqliteDatabaseAdapter } from "@sdxc/desktop/data-table";
import { Database } from "remix/data-table";

import { MIGRATIONS } from "~/database/migrations";

export async function openDatabase(name = "notes"): Promise<Database> {
	let db = new Database(createSqliteDatabaseAdapter(name));
	await db.migrate(MIGRATIONS);
	return db;
}
```

Open and migrate it in the server entry before serving, so the first request finds the tables:

```typescript {% title="bootstrap/server.ts" %}
import { serve } from "@sdxc/desktop";

import { openDatabase } from "~/app/initializers/database";
import { createWebRouter } from "~/app/initializers/router";

let database = await openDatabase();
serve(createWebRouter({ database }));
```

From there, a model queries it with data-table as it would any database:

```typescript {% title="app/models/notes.ts" %}
import type { Database } from "remix/data-table";

import { column as c, table } from "remix/data-table";

const NOTES = table({
	name: "notes",
	columns: { id: c.integer().primaryKey(), body: c.text() },
});

export function createNoteStore(db: Database) {
	return {
		list: () => db.findMany(NOTES, { orderBy: ["id", "desc"] }),
		add: (body: string) => db.exec("insert into notes (body) values (?)", [body]),
	};
}
```

> [!NOTE]
> `db.transaction(async (tx) => …)` is atomic: its statements commit together, or none do when the
> callback throws. Query through `tx` inside it, since other callers wait for the transaction to
> end. [Node APIs in a desktop app](/pkg/desktop/guides/node-apis) covers transactions in full.

`sqlite.path(name)` answers the database file, for a backup or to show it in Finder. `sqlite.list()`
names every database the app has made, and `sqlite.remove(name)` deletes one.

## Keep secrets in the keychain

A token or a password belongs in the login keychain, which macOS encrypts and keeps to the app.
`keychain.createStorage()` answers an async `localStorage` over the app's own items: `set(key,
value)` stores a string, `get` answers `null` when there is none, and `has`, `delete`, `keys` and
`clear` round it out:

```typescript {% title="app/models/private-note.ts" %}
import * as keychain from "@sdxc/desktop/macos/keychain";
import { isSuccess } from "@sdxc/result";

const SECRETS = keychain.createStorage({ label: "Notes private note" });

export async function readPrivateNote(): Promise<string> {
	let secret = await SECRETS.get("private-note");
	return isSuccess(secret) ? (secret.data ?? "") : "";
}

export async function savePrivateNote(text: string) {
	if (text.trim() === "") return SECRETS.delete("private-note");
	return SECRETS.set("private-note", text);
}
```

`label` is the name Keychain Access shows for each item. Items live under the app's bundle
identifier, and a `service` option files them under another name, which related apps can share.
Creating a storage touches nothing, so macOS asks for access only on the first read or write.

A `schema` with one Standard Schema per key (remix/data-schema, Zod, Valibot) makes the values
typed JSON. Each write and read is checked, and a value that fails answers `invalid`:

```typescript {% title="app/models/session.ts" %}
import * as keychain from "@sdxc/desktop/macos/keychain";
import * as s from "remix/data-schema";

const SESSIONS = keychain.createStorage({
	schema: { session: s.object({ id: s.string(), expires: s.number() }) },
});

await SESSIONS.set("session", { id, expires: Date.now() + 3_600_000 });
let session = await SESSIONS.get("session"); // Result<{ id: string; expires: number } | null>
```

On a storage with a schema, `clear()` removes only the declared keys, so items another part of the
app keeps under the same service stay.

`auth: { reason, maxAge }` puts Touch ID, or the account password, in front of every `get`. A read
then shows the prompt first and fails with `cancelled` when the user dismisses it:

```typescript {% title="app/models/private-note.ts" %}
const GUARDED = keychain.createStorage({
	label: "Notes private note",
	auth: { reason: "show your private note", maxAge: 300_000 },
});
```

`sync: true` keeps the items in iCloud Keychain on the user's other Macs, and `group:
"com.example.shared"` files them in an access group that every app of the team declaring it in the
config's `keychainGroups` shares. Both need an app signed with a provisioning profile (see
[Ship your app](/pkg/desktop/guides/ship-your-app)), and fail with `unsupported` otherwise.

## Ask for Touch ID

`auth.guard()` from `@sdxc/desktop/macos/auth` is middleware that asks for Touch ID before a route runs.
Put it in front of the page, and navigating there shows the system prompt; a request that does
not pass never reaches the controller:

```typescript {% title="app/initializers/router.tsx" %}
import * as auth from "@sdxc/desktop/macos/auth";

router.map(
	routes.vault,
	lazy(
		() => import("~/app/http/controllers/vault"),
		[
			auth.guard({
				reason: "show your private note",
				scope: "vault",
				password: true,
				maxAge: 5 * 60_000,
			}),
		],
	),
);
```

macOS shows the reason after "Notes is trying to", so write it as the rest of that sentence.
`password: true` lets the user type the account password instead. `maxAge` keeps a pass good for
five minutes, for every window and the server, so the page's own form posts skip the prompt.
Only a check with the same `scope` reuses the pass; without one, the scope is the reason.
Leaving the page aborts the request, which closes the prompt.

A failed check answers 401. `onFailure(context, error)` answers something else, such as a redirect
home with a notice; the error's code is `cancelled`, `locked` when the sensor is locked and no
password was allowed, `unavailable` when the Mac has no sensor and no password was allowed, or
`failed`.

Outside a route, `auth.verify(reason, options)` runs the same check and takes a `signal`, which
closes the prompt and fails with `aborted` when it fires.
`auth.forget()` drops every pass, for a Lock menu item, `auth.verifiedAt("vault")` answers when the
scope last passed as a `Date`, `auth.hasChanged()` answers whether the enrolled fingers changed
since then, and `auth.sensor()` answers which sensor the Mac has, for a button's label.

## Test with real SQL

`sqliteStubs()` from `@sdxc/desktop/test/sqlite` answers the `sqlite` module from in-memory
`node:sqlite` databases, so migrations and queries run for real. Each call starts with empty
databases:

```typescript {% title="app/models/notes.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { sqliteStubs } from "@sdxc/desktop/test/sqlite";
import { expect, test } from "vitest";

import { openDatabase } from "~/app/initializers/database";
import { createNoteStore } from "~/app/models/notes";

test("lists the newest note first", async () => {
	let native = stubNative({ ...sqliteStubs() });
	let notes = createNoteStore(await openDatabase());

	await notes.add("Milk");
	await notes.add("Eggs");

	expect((await notes.list()).map((note) => note.body)).toEqual(["Eggs", "Milk"]);
	native.restore();
});
```

## Where to go next

- [Open and save files](/pkg/desktop/guides/files) — import notes from files the user picks or
  drops.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — where the database lives in an App Store
  build.
- [`@sdxc/desktop`](/pkg/desktop) — the `sqlite`, `keychain` and `auth` modules in full.
