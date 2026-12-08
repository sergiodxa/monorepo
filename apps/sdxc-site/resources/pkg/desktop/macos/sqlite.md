---
title: Query SQLite databases
description: Run SQL against SQLite files the app keeps in its Application Support folder, with bound values, atomic batches, transactions that roll back on failure, and backups.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 35
lastUpdated: 2026-12-07
outcomes:
    - "How to open a database, migrate it and run queries with bound values from a route"
    - "How to apply several writes all or nothing with a batch or a transaction"
    - "How to find, back up, close and remove a database file"
---

The `sqlite` module runs SQL against SQLite files the app keeps in its Application Support folder,
one file per name, off the main thread one statement at a time. `sqlite.open(name)` binds every
call to one database, `begin()` and `transaction()` hold it for a transaction, and one-off
functions take the name instead. This guide stores the notes of a notes app.

```bash
npm add @sdxc/desktop @sdxc/result
```

For models written with `remix/data-table`, `createSqliteDatabaseAdapter(name)` from
`@sdxc/desktop/data-table` runs on this module; see [Store data](/pkg/desktop/guides/store-data).
This guide covers the SQL underneath, for when you want it directly.

## Open and migrate a database

`sqlite.open(name)` answers a database handle and reads nothing: the file at
`~/Library/Application Support/<identifier>/Databases/<name>.sqlite` is made on the first call.
Names are letters, digits, `.`, `-` and `_`. `exec(sql)` runs a script of several statements,
which suits a migration:

```typescript {% title="app/initializers/database.ts" %}
import * as sqlite from "@sdxc/desktop/macos/sqlite";
import { isFailure } from "@sdxc/result";

export const DB = sqlite.open("notes");

const SCHEMA = `
	create table if not exists notes (
		id integer primary key autoincrement,
		body text not null,
		pinned integer not null default 0,
		created_at text not null
	);
	create index if not exists notes_created_at on notes (created_at);
`;

export async function migrate() {
	let migrated = await DB.exec(SCHEMA);
	if (isFailure(migrated)) return migrated;
	return DB.query("pragma user_version = 1");
}
```

Run `migrate()` in the server entry before `serve()`, so the first request finds the tables. The
server bundle reads no files, so the schema ships in the bundle as SQL.

## Query

`query(sql, values)` binds `values` to the `?` placeholders in order and answers the `rows`, the
number of rows it `changes`, and the `lastInsertRowId`. Type the rows with a generic:

```typescript {% title="app/http/controllers/notes.ts" %}
import { isFailure } from "@sdxc/result";
import { createController } from "remix/router";

import { DB } from "~/app/initializers/database";
import routes from "~/routes/web";

interface NoteRow {
	id: number;
	body: string;
	pinned: number;
	created_at: string;
}

export default createController(routes.notes, {
	actions: {
		async index(ctx) {
			let notes = await DB.query<NoteRow>(
				"select * from notes order by pinned desc, created_at desc limit ?",
				[50],
				{ signal: ctx.request.signal },
			);
			if (isFailure(notes))
				return new Response(notes.error.message, { status: 500 });
			return Response.json(notes.data.rows);
		},
		async action(ctx) {
			let form = await ctx.request.formData();
			let body = String(form.get("body") ?? "").trim();
			if (body === "")
				return new Response("A note needs text.", { status: 422 });
			let created = await DB.query(
				"insert into notes (body, created_at) values (?, ?)",
				[body, new Date()],
			);
			if (isFailure(created))
				return new Response(created.error.message, { status: 500 });
			return Response.json(
				{ id: created.data.lastInsertRowId },
				{ status: 201 },
			);
		},
	},
});
```

Values go in as SQLite stores them: booleans as 0 or 1, a `Date` as ISO text, a `Uint8Array` as a
blob, and `null` as `NULL`. A blob reads back as a `Uint8Array`, and an integer column outside
±2^53 reads back as a `bigint`, so large ids never lose precision.

A call takes a `signal`. Aborting it fails a call that is still waiting for another transaction
with `aborted`; pass the request's, so an abandoned request stops waiting.

## Write all or nothing with a batch

`batch(statements)` runs every statement atomically: all of them apply, or none do. It answers one
result per statement:

```typescript {% title="app/models/notes.ts" %}
import { DB } from "~/app/initializers/database";

export async function pinOnly(id: number) {
	return DB.batch([
		{ sql: "update notes set pinned = 0 where pinned = 1" },
		{ sql: "update notes set pinned = 1 where id = ?", values: [id] },
	]);
}
```

## Run a transaction

`transaction(callback)` runs the callback in a transaction: a success commits it, and a failure, a
throw or an abort of its `signal` rolls it back. Inside, query through the `tx` it hands you; a
call through the database waits until the transaction ends. Use it when a later statement depends
on an earlier one's result:

```typescript {% title="app/models/notes.ts" %}
import { failure, isFailure, success } from "@sdxc/result";

import { DB } from "~/app/initializers/database";

export async function moveToNotebook(
	noteId: number,
	notebook: string,
	signal: AbortSignal,
) {
	return DB.transaction(
		async (tx, signal) => {
			let found = await tx.query<{ id: number }>(
				"select id from notebooks where name = ?",
				[notebook],
				{ signal },
			);
			if (isFailure(found)) return found;
			let id = found.data.rows[0]?.id;
			if (id === undefined) {
				let created = await tx.query(
					"insert into notebooks (name) values (?)",
					[notebook],
				);
				if (isFailure(created)) return created;
				id = created.data.lastInsertRowId;
			}
			let moved = await tx.query(
				"update notes set notebook_id = ? where id = ?",
				[id, noteId],
			);
			if (isFailure(moved)) return moved;
			if (moved.data.changes === 0) {
				return failure(new Error(`Note ${noteId} no longer exists.`));
			}
			return success(id);
		},
		{ signal, timeout: 5000 },
	);
}
```

The callback's own `signal` aborts when the transaction ends, so work you start for it stops with
it. `timeout` is how long the transaction may sit without a statement before the host rolls it
back (15 seconds by default).

When the steps do not fit in one callback, `begin()` answers the transaction itself, with
`query`, `exec`, `batch`, `commit()` and `rollback()`. A transaction holds the database, so every
call from outside waits until you commit or roll back:

```typescript {% title="app/models/notes.ts" %}
import { isFailure } from "@sdxc/result";

import { DB } from "~/app/initializers/database";

export async function replaceAll(bodies: string[], signal: AbortSignal) {
	let begun = await DB.begin({ signal });
	if (isFailure(begun)) return begun;
	let tx = begun.data;
	let cleared = await tx.exec("delete from notes");
	if (isFailure(cleared)) {
		await tx.rollback();
		return cleared;
	}
	for (let body of bodies) {
		let added = await tx.query(
			"insert into notes (body, created_at) values (?, ?)",
			[body, new Date()],
		);
		if (isFailure(added)) {
			await tx.rollback();
			return added;
		}
	}
	return tx.commit();
}
```

## Find, back up and remove a database

`path()` answers the database file, made on demand, for a backup or `shell.showInFinder()`.
`close()` closes the connection, and the next call opens it again. `remove()` deletes the file
with its WAL and shared-memory files, waiting for a transaction that holds it, and the next call
starts it empty. `sqlite.list()` answers the names of every database the app has made, sorted:

```typescript {% title="app/services/backup.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import * as sqlite from "@sdxc/desktop/macos/sqlite";
import { isFailure } from "@sdxc/result";

export async function backUpAll(folder: string) {
	let names = await sqlite.list();
	if (isFailure(names)) return names;
	for (let name of names.data) {
		let db = sqlite.open(name);
		let checkpoint = await db.query("pragma wal_checkpoint(truncate)");
		if (isFailure(checkpoint)) return checkpoint;
		let file = await db.path();
		if (isFailure(file)) return file;
		let copied = await files.cp(file.data, `${folder}/${name}.sqlite`);
		if (isFailure(copied)) return copied;
	}
	return names;
}
```

The one-off `sqlite.query(name, sql, values)`, `exec`, `batch`, `path`, `close` and `remove` do
the same as the handle's methods, for a single call.

## Test against real SQLite

`sqliteStubs()` from `@sdxc/desktop/test/sqlite` runs the module over in-memory `node:sqlite`
databases, so a test checks the real SQL without the app:

```typescript {% title="app/models/notes.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { sqliteStubs } from "@sdxc/desktop/test/sqlite";
import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { DB, migrate } from "~/app/initializers/database";
import { pinOnly } from "~/app/models/notes";

test("pins one note at a time", async () => {
	let native = stubNative(sqliteStubs());
	await migrate();
	await DB.query(
		"insert into notes (body, created_at, pinned) values ('a', ?, 1)",
		[new Date()],
	);
	await DB.query("insert into notes (body, created_at) values ('b', ?)", [
		new Date(),
	]);
	expect(isSuccess(await pinOnly(2))).toBe(true);
	let pinned = await DB.query("select body from notes where pinned = 1");
	expect(isSuccess(pinned) && pinned.data.rows).toEqual([{ body: "b" }]);
	native.restore();
});
```

## Failures

| Code         | What it means for you                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `invalid`    | The SQL or the call is wrong: a value count that does not match the placeholders, or a database name with other characters.              |
| `constraint` | A constraint refused the write, such as a duplicate unique value. Tell the user what conflicts.                                          |
| `ended`      | The transaction already ended: its idle timeout passed, it was committed or rolled back, or the server bundle reloaded. Start a new one. |
| `aborted`    | The call's or the transaction's `signal` aborted. A transaction rolls back.                                                              |
| `failed`     | SQLite refused the statement for another reason, such as a syntax error or a full disk.                                                  |
| `bridge`     | The call never reached macOS, such as code running outside the app.                                                                      |

## Pattern: Full-text search over notes

Keep an FTS5 table in step with the notes with triggers, then rank matches with a highlighted
snippet.

```typescript {% title="app/models/search.ts" %}
import * as sqlite from "@sdxc/desktop/macos/sqlite";
import { isFailure, success } from "@sdxc/result";

const DB = sqlite.open("notes");

const SEARCH_SCHEMA = `
	create virtual table if not exists notes_fts using fts5(body, content='notes', content_rowid='id');
	create trigger if not exists notes_ai after insert on notes begin
		insert into notes_fts (rowid, body) values (new.id, new.body);
	end;
	create trigger if not exists notes_ad after delete on notes begin
		insert into notes_fts (notes_fts, rowid, body) values ('delete', old.id, old.body);
	end;
	create trigger if not exists notes_au after update on notes begin
		insert into notes_fts (notes_fts, rowid, body) values ('delete', old.id, old.body);
		insert into notes_fts (rowid, body) values (new.id, new.body);
	end;
`;

interface SearchHit {
	id: number;
	snippet: string;
}

export async function setUpSearch() {
	return DB.exec(SEARCH_SCHEMA);
}

export async function search(text: string, signal: AbortSignal) {
	let terms = text
		.split(/\s+/)
		.filter(Boolean)
		.map((term) => `"${term.replaceAll('"', '""')}"*`)
		.join(" ");
	if (terms === "") return success([]);
	let hits = await DB.query<SearchHit>(
		`select rowid as id, snippet(notes_fts, 0, '<mark>', '</mark>', '…', 12) as snippet
		from notes_fts where notes_fts match ? order by rank limit 20`,
		[terms],
		{ signal },
	);
	if (isFailure(hits)) return hits;
	return success(hits.data.rows);
}
```

## Pattern: Numbered migrations with user_version

Store the schema version in SQLite's `user_version` and apply each newer migration in its own
batch, so a failed step leaves the database at the last good version.

```typescript {% title="app/initializers/migrate.ts" %}
import type { BatchStatement } from "@sdxc/desktop/macos/sqlite";

import * as sqlite from "@sdxc/desktop/macos/sqlite";
import { isFailure, success } from "@sdxc/result";

const MIGRATIONS: BatchStatement[][] = [
	[
		{
			sql: "create table notes (id integer primary key, body text not null, created_at text not null)",
		},
	],
	[{ sql: "alter table notes add column pinned integer not null default 0" }],
	[
		{
			sql: "create table tags (id integer primary key, name text not null unique)",
		},
		{
			sql: "create table note_tags (note_id integer not null, tag_id integer not null)",
		},
	],
];

export async function migrate(name: string) {
	let db = sqlite.open(name);
	let current = await db.query<{ user_version: number }>("pragma user_version");
	if (isFailure(current)) return current;
	let version = current.data.rows[0]?.user_version ?? 0;
	for (let [index, steps] of MIGRATIONS.entries()) {
		if (index < version) continue;
		let applied = await db.batch([
			...steps,
			{ sql: `pragma user_version = ${index + 1}` },
		]);
		if (isFailure(applied)) return applied;
	}
	return success(MIGRATIONS.length);
}
```

## Where to go next

Model records with `remix/data-table` in [Store data](/pkg/desktop/guides/store-data), copy a
backup with [Files](/pkg/desktop/guides/macos/files), or ask where to save it with
[Dialogs](/pkg/desktop/guides/macos/dialogs).
