/**
 * `remix/data-table` running through the `sqlite` native module: migrations, typed reads
 * and writes, raw SQL, constraint failures and transactions that roll back, against real
 * SQL in an in-memory database standing in for the host's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	between,
	column as c,
	Database,
	eq,
	ilike,
	inList,
	isNull,
	or,
	query,
	table,
} from "@remix-run/data-table";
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

/** Tags on a note, to join against {@link NOTES}. */
const TAGS = table({
	name: "tags",
	columns: { id: c.integer().primaryKey(), note_id: c.integer(), name: c.text() },
});

/** The migration that creates {@link NOTES} and {@link TAGS}. */
const MIGRATIONS = [
	{
		id: "20261206000000",
		name: "create_notes",
		up: "create table notes (id integer primary key, body text not null unique, pinned integer not null default 0, meta text); create table tags (id integer primary key, note_id integer, name text);",
		down: "drop table tags; drop table notes;",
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

	test("filters with in, ilike, between, null and or", async () => {
		let db = await migrated();
		await db.createMany(NOTES, [
			{ id: 1, body: "Alpha", pinned: false, meta: null },
			{ id: 2, body: "beta", pinned: true, meta: { n: 2 } },
			{ id: 3, body: "Gamma", pinned: false, meta: { n: 3 } },
		]);

		let notes = () => db.query(NOTES).orderBy("id", "asc");
		let ids = (rows: { id: number }[]) => rows.map((row) => row.id);

		expect(
			ids(
				await notes()
					.where(inList("id", [1, 3]))
					.all(),
			),
		).toEqual([1, 3]);
		expect(ids(await notes().where(ilike("body", "ALP%")).all())).toEqual([1]);
		expect(
			ids(
				await notes()
					.where(between("id", 2, 3))
					.all(),
			),
		).toEqual([2, 3]);
		expect(ids(await notes().where(isNull("meta")).all())).toEqual([1]);
		expect(
			ids(
				await notes()
					.where(or(eq("id", 1), eq("pinned", true)))
					.all(),
			),
		).toEqual([1, 2]);
		expect(ids(await notes().where(inList("id", [])).all())).toEqual([]);
	});

	test("joins another table", async () => {
		let db = await migrated();
		await db.create(NOTES, { id: 1, body: "tagged", pinned: false, meta: null });
		await db.create(TAGS, { id: 10, note_id: 1, name: "work" });

		let joined = await db.exec(
			query(TAGS)
				.join(NOTES, eq(TAGS.note_id, NOTES.id))
				.select({ tag: TAGS.name, body: NOTES.body }),
		);

		expect(joined).toEqual([{ tag: "work", body: "tagged" }]);
	});

	test("upserts on the primary key and returns the decoded row", async () => {
		let db = await migrated();
		await db.create(NOTES, { id: 1, body: "draft", pinned: false, meta: null });

		let result = await db
			.query(NOTES)
			.upsert(
				{ id: 1, body: "final", pinned: true, meta: { done: true } },
				{ returning: ["id", "pinned", "meta"] },
			);

		expect(result).toMatchObject({
			affectedRows: 1,
			insertId: 1,
			row: { id: 1, pinned: true, meta: { done: true } },
		});
	});

	test("inserts many rows and reports the last id", async () => {
		let db = await migrated();
		let result = await db.query(NOTES).insertMany([
			{ body: "one", pinned: false, meta: null },
			{ body: "two", pinned: false, meta: null },
		]);

		expect(result).toMatchObject({ affectedRows: 2, insertId: 2 });
		expect(await db.query(NOTES).where({ pinned: false }).count()).toBe(2);
		expect(await db.query(NOTES).where({ body: "three" }).exists()).toBe(false);
	});

	test("checks tables and columns inside and outside a transaction", async () => {
		let db = await migrated();

		expect(await db.hasTable({ name: "notes" })).toBe(true);
		expect(await db.hasColumn({ name: "notes" }, "body")).toBe(true);
		expect(await db.hasColumn({ name: "notes" }, "missing")).toBe(false);
		await db.transaction(async (tx) => {
			await tx.executeScript("create table extra (id integer)");
			expect(await tx.hasTable({ name: "extra" })).toBe(true);
		});
	});

	test("wipes by deleting the database and closes its connection", async () => {
		STUB.native = stubNative({ ...sqliteStubs(), "sqlite.remove": {}, "sqlite.close": {} });
		let db = new Database(createSqliteDatabaseAdapter("notes"));
		await db.wipe();
		await db.close();

		expect(STUB.native.calls.map((entry) => [entry.method, entry.args])).toEqual(
			expect.arrayContaining([
				["remove", { database: "notes" }],
				["close", { database: "notes" }],
			]),
		);
	});
});
