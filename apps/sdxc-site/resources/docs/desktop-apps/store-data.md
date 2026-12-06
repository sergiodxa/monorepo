---
title: Store data
description: Keep records in SQLite through remix/data-table, secrets in the keychain, and put a Touch ID prompt in front of the private ones, then test the real SQL without the app.
section:
    title: Desktop apps
    order: 4.8
order: 6
lastUpdated: 2026-12-06
outcomes:
    - "How to open and migrate a SQLite database with `remix/data-table` inside the app"
    - "Where a secret belongs, and how to ask for Touch ID before showing it"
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
serve(createWebRouter({ database }), { storage: localStorage });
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

> [!WARNING]
> Statements run one at a time, and each commits on its own: a data-table transaction groups
> statements and keeps every one that ran. Write a multi-step change as a single statement, or so
> repeating it is safe. `sqlite.batch(name, statements)` from `@sdxc/desktop/native` runs several
> statements in one real transaction, all or none.

`sqlite.path(name)` answers the database file, for a backup or to show it in Finder.

## Keep secrets in the keychain

A token or a password belongs in the login keychain, which macOS encrypts and keeps to the app.
`keychain.set(account, secret)` stores it under the app's bundle identifier, and `get` answers
`null` when there is none:

```typescript {% title="app/models/private-note.ts" %}
import { keychain } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

const ACCOUNT = "private-note";

export async function readPrivateNote(): Promise<string> {
	let secret = await keychain.get(ACCOUNT);
	return isSuccess(secret) ? (secret.data ?? "") : "";
}

export async function savePrivateNote(text: string) {
	if (text.trim() === "") return keychain.remove(ACCOUNT);
	return keychain.set(ACCOUNT, text, { label: "Notes private note" });
}
```

`label` is the name Keychain Access shows. `accounts()` lists every account the app stored, and a
`service` option addresses items under another name.

## Ask for Touch ID

`auth.authenticate(reason)` shows the system prompt and succeeds once the user is verified. Each
call is its own prompt, so a success covers the one action that asked:

```typescript {% title="app/services/vault.ts" %}
import { auth } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

const UNLOCK_MS = 5 * 60 * 1000;

const VAULT = { unlockedAt: 0 };

export async function unlockVault(): Promise<boolean> {
	let verified = await auth.authenticate("show your private note", {
		allowPassword: true,
	});
	if (isSuccess(verified)) VAULT.unlockedAt = Date.now();
	return isSuccess(verified);
}

export function isVaultUnlocked(now = Date.now()): boolean {
	return now - VAULT.unlockedAt < UNLOCK_MS;
}
```

The vault's page shows `readPrivateNote()` while `isVaultUnlocked()`, and a form posting to a route
that calls `unlockVault()` otherwise.

macOS shows the reason after "Notes is trying to", so write it as the rest of that sentence.
`allowPassword: true` lets the user type the account password instead. A failure's code is
`cancelled` for a dismissed prompt, `unavailable-biometry` when no finger is enrolled, and `failed`
when the check did not pass. `auth.availability()` answers whether biometry can run and which
sensor the Mac has, for the button's label.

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

- [Open and save files](/docs/desktop-apps/files) — import notes from files the user picks or
  drops.
- [Ship your app](/docs/desktop-apps/ship-your-app) — where the database lives in an App Store
  build.
- [`@sdxc/desktop`](/api/desktop) — the `sqlite`, `keychain` and `auth` modules in full.
