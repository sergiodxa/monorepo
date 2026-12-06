/**
 * `remix/data-table` running through the `sqlite` native module: migrations, typed reads
 * and writes, raw SQL, constraint failures and transactions that roll back, against real
 * SQL in an in-memory database standing in for the host's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { column as c, Database, table } from "remix/data-table";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "./test.js";

import { createSqliteDatabaseAdapter } from "./data-table.js";
import { sqliteStubs } from "./test-sqlite.js";
import { stubNative } from "./test.js";

/** The notes table the tests read and write. */
const NOTES = table({
	name: "notes",
	columns: {
		id: c.integer().primaryKey(),
		body: c.text(),
		pinned: c.boolean(),
		meta: c.json(),
	},
});

/** The migration that creates {@link NOTES}. */
const MIGRATIONS = [
	{
		id: "20261206000000",
		name: "create_notes",
		up: "create table notes (id integer primary key, body text not null unique, pinned integer not null default 0, meta text);",
		down: "drop table notes;",
	},
];

/** The stub the running test installed. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A migrated database named `name` over fresh in-memory SQLite. */
async function migrated(name = "notes"): Promise<Database> {
	STUB.native = stubNative(sqliteStubs());
	let db = new Database(createSqliteDatabaseAdapter(name));
	await db.migrate(MIGRATIONS);
	return db;
}

describe("createSqliteDatabaseAdapter", () => {
	test("migrates, then writes and reads typed rows", async () => {
		let db = await migrated();
		await db.create(NOTES, { id: 1, body: "first", pinned: true, meta: { color: "yellow" } });
		await db.create(NOTES, { id: 2, body: "second", pinned: false, meta: null });

		let pinned = await db.findOne(NOTES, { where: { pinned: true } });
		let all = await db.findMany(NOTES, { orderBy: ["id", "desc"] });

		expect(pinned).toEqual({ id: 1, body: "first", pinned: true, meta: { color: "yellow" } });
		expect(all.map((note) => note.body)).toEqual(["second", "first"]);
	});

	test("runs raw SQL and reports affected rows", async () => {
		let db = await migrated();
		await db.create(NOTES, { id: 1, body: "gone soon", pinned: false, meta: null });

		let removed = await db.exec("delete from notes where id = ?", [1]);
		let left = await db.exec("select count(*) as count from notes");

		expect(removed.affectedRows).toBe(1);
		expect(left.rows).toEqual([{ count: 0 }]);
	});

	test("rejects a write that breaks a constraint", async () => {
		let db = await migrated();
		await db.create(NOTES, { id: 1, body: "only once", pinned: false, meta: null });

		await expect(
			db.create(NOTES, { id: 2, body: "only once", pinned: false, meta: null }),
		).rejects.toMatchObject({ cause: { code: "constraint" } });
	});

	test("keeps each database name apart", async () => {
		let db = await migrated("notes");
		await db.create(NOTES, { id: 1, body: "in notes", pinned: false, meta: null });
		let other = new Database(createSqliteDatabaseAdapter("other"));
		await other.migrate(MIGRATIONS);

		expect(await other.findMany(NOTES)).toEqual([]);
	});

	test("rolls back every write of a failing transaction", async () => {
		let db = await migrated();
		await db.create(NOTES, { id: 1, body: "kept", pinned: false, meta: null });

		await expect(
			db.transaction(async (tx) => {
				await tx.create(NOTES, { id: 2, body: "undone", pinned: false, meta: null });
				await tx.create(NOTES, { id: 3, body: "kept", pinned: false, meta: null });
			}),
		).rejects.toMatchObject({ cause: { code: "constraint" } });

		expect((await db.findMany(NOTES)).map((note) => note.body)).toEqual(["kept"]);
	});

	test("commits a transaction that finishes", async () => {
		let db = await migrated();
		await db.transaction(async (tx) => {
			await tx.create(NOTES, { id: 1, body: "one", pinned: false, meta: null });
			await tx.create(NOTES, { id: 2, body: "two", pinned: false, meta: null });
		});

		expect(await db.count(NOTES)).toBe(2);
	});

	test("rolls a nested scope back to its savepoint only", async () => {
		let db = await migrated();
		await db.transaction(async (tx) => {
			await tx.create(NOTES, { id: 1, body: "outer", pinned: false, meta: null });
			await tx
				.transaction(async (inner) => {
					await inner.create(NOTES, { id: 2, body: "inner", pinned: false, meta: null });
					throw new Error("undo the inner scope");
				})
				.catch(() => null);
		});

		expect((await db.findMany(NOTES)).map((note) => note.body)).toEqual(["outer"]);
	});

	test("holds other writers until the transaction ends", async () => {
		let db = await migrated();
		let release = Promise.withResolvers<void>();
		let scope = db.transaction(async (tx) => {
			await tx.create(NOTES, { id: 1, body: "first", pinned: false, meta: null });
			await release.promise;
		});
		await Promise.resolve();
		let outside = db.create(NOTES, { id: 2, body: "second", pinned: false, meta: null });
		release.resolve();
		await scope;
		await outside;

		expect(await db.count(NOTES)).toBe(2);
	});

	test("undoes a migration whose script fails halfway", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = new Database(createSqliteDatabaseAdapter("broken"));

		await expect(
			db.migrate([
				{
					id: "20261206000001",
					name: "half_done",
					up: "create table a (id integer); create table a (id integer);",
					down: "drop table a;",
				},
			]),
		).rejects.toBeDefined();

		let tables = await db.exec("select name from sqlite_master where name = 'a'");
		expect(tables.rows).toEqual([]);
	});
});
