/**
 * The `sqlite` module's calls: values cross with bytes as base64 and big integers as text,
 * rows come back decoded, an opened database and its transactions bind every call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, success } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sqliteStubs } from "../test-sqlite.js";
import { stubNative } from "../test.js";

import * as sqlite from "./sqlite.js";

/** The stub the running test installed. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A query answer as the host sends it. */
function answer(results: Record<string, unknown>[] = []) {
	return { value: { results, changes: 0, lastRowId: 0 } };
}

describe("sqlite", () => {
	test("sends bytes, dates, booleans and big integers in a form Swift binds", async () => {
		STUB.native = stubNative({ "sqlite.query": answer() });
		await sqlite.query("app", "insert into t values (?, ?, ?, ?, ?, ?)", [
			new Uint8Array([1, 2, 3]),
			true,
			null,
			"text",
			new Date("2026-12-06T00:00:00.000Z"),
			9_007_199_254_740_993n,
		]);

		expect(STUB.native.calls[0]).toEqual({
			module: "sqlite",
			method: "query",
			args: {
				database: "app",
				sql: "insert into t values (?, ?, ?, ?, ?, ?)",
				values: [
					{ blob: "AQID" },
					true,
					null,
					"text",
					"2026-12-06T00:00:00.000Z",
					{ bigint: "9007199254740993" },
				],
			},
		});
	});

	test("reads an integer past 2^53 back as an exact bigint", async () => {
		STUB.native = stubNative({ "sqlite.query": answer([{ id: { bigint: "9007199254740993" } }]) });
		let read = await sqlite.query<{ id: bigint }>("app", "select id from t");

		expect(isSuccess(read) && read.data.rows[0]?.id).toBe(9_007_199_254_740_993n);
	});

	test("sends and reads a blob larger than the argument limit", async () => {
		let bytes = new Uint8Array(512 * 1024).map((_, index) => index % 251);
		let encoded = Buffer.from(bytes).toString("base64");
		STUB.native = stubNative({ "sqlite.query": answer([{ data: { blob: encoded } }]) });
		let read = await sqlite.query<{ data: Uint8Array }>("app", "select ?", [bytes]);

		expect(STUB.native.calls[0]?.args).toMatchObject({ values: [{ blob: encoded }] });
		expect(isSuccess(read) && read.data.rows[0]?.data).toEqual(bytes);
	});

	test("the in-memory stubs store a large blob and an exact big integer", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		let bytes = new Uint8Array(512 * 1024).map((_, index) => index % 251);
		await db.exec("create table t (id integer, data blob)");
		await db.query("insert into t values (?, ?)", [9_007_199_254_740_993n, bytes]);
		let read = await db.query<{ id: bigint; data: Uint8Array }>("select id, data from t");

		expect(isSuccess(read) && read.data.rows[0]?.id).toBe(9_007_199_254_740_993n);
		expect(isSuccess(read) && read.data.rows[0]?.data).toEqual(bytes);
	});

	test("the in-memory stubs list databases and remove one empty", async () => {
		STUB.native = stubNative(sqliteStubs());
		await sqlite.exec("notes", "create table t (n integer)");
		await sqlite.exec("cache", "create table t (n integer)");
		let names = await sqlite.list();
		await sqlite.remove("notes");
		let gone = await sqlite.query("notes", "select * from t");

		expect(isSuccess(names) && names.data).toEqual(["cache", "notes"]);
		expect(isFailure(gone) && gone.error.message).toContain("no such table");
	});

	test("round-trips a blob and reports changes and the last rowid", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table files (id integer primary key, data blob)");
		let inserted = await db.query("insert into files (data) values (?)", [
			new Uint8Array([9, 8, 7]),
		]);
		let read = await db.query<{ data: Uint8Array }>("select data from files");

		expect(isSuccess(inserted) && inserted.data).toEqual({
			rows: [],
			changes: 1,
			lastInsertRowId: 1,
		});
		expect(isSuccess(read) && read.data.rows[0]?.data).toEqual(new Uint8Array([9, 8, 7]));
	});

	test("a batch applies every statement or none", async () => {
		STUB.native = stubNative(sqliteStubs());
		await sqlite.exec("app", "create table t (id integer primary key)");
		let failed = await sqlite.batch("app", [
			{ sql: "insert into t values (?)", values: [1] },
			{ sql: "insert into t values (?)", values: [1] },
		]);
		let count = await sqlite.query<{ n: number }>("app", "select count(*) as n from t");

		expect(isFailure(failed) && failed.error.code).toBe("constraint");
		expect(isSuccess(count) && count.data.rows[0]?.n).toBe(0);
	});

	test("a rolled-back transaction leaves nothing behind", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");
		let tx = await db.begin();
		if (!isSuccess(tx)) return expect.unreachable(tx.error.message);
		await tx.data.query("insert into t values (?)", [1]);
		await tx.data.batch([{ sql: "insert into t values (2)" }]);
		await tx.data.rollback();
		let after = await db.query("select count(*) as count from t");

		expect(STUB.native.calls[1]).toMatchObject({ method: "begin", args: { database: "app" } });
		expect(STUB.native.calls[2]?.args).toMatchObject({ database: "app", transaction: tx.data.id });
		expect(STUB.native.calls[3]?.args).toMatchObject({ transaction: tx.data.id });
		expect(isSuccess(after) && after.data.rows).toEqual([{ count: 0 }]);
	});

	test("calls outside a transaction wait for it to commit", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");
		let tx = await db.begin();
		if (!isSuccess(tx)) return expect.unreachable(tx.error.message);
		let outside = db.query("select count(*) as count from t");
		await tx.data.query("insert into t values (?)", [1]);
		await tx.data.commit();
		let read = await outside;

		expect(isSuccess(read) && read.data.rows).toEqual([{ count: 1 }]);
	});

	test("a statement in an ended transaction fails with ended", async () => {
		STUB.native = stubNative(sqliteStubs());
		let tx = await sqlite.open("app").begin();
		if (!isSuccess(tx)) return expect.unreachable(tx.error.message);
		await tx.data.commit();
		let late = await tx.data.query("select 1");

		expect(isFailure(late) && late.error.code).toBe("ended");
	});

	test("an idle transaction rolls back after its timeout", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");
		let tx = await db.begin({ timeout: 10 });
		if (!isSuccess(tx)) return expect.unreachable(tx.error.message);
		await tx.data.query("insert into t values (1)");
		let after = await db.query("select count(*) as count from t");

		expect(isSuccess(after) && after.data.rows).toEqual([{ count: 0 }]);
		expect(STUB.native.calls[1]?.args).toEqual({ database: "app", timeout: 10 });
	});

	test("aborting begin's signal rolls the transaction back", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");
		let controller = new AbortController();
		let tx = await db.begin({ signal: controller.signal });
		if (!isSuccess(tx)) return expect.unreachable(tx.error.message);
		await tx.data.query("insert into t values (1)");
		controller.abort();
		let after = await db.query("select count(*) as count from t");
		let late = await tx.data.query("insert into t values (2)");
		let committed = await tx.data.commit();

		expect(isSuccess(after) && after.data.rows).toEqual([{ count: 0 }]);
		expect(isFailure(late) && late.error.code).toBe("aborted");
		expect(isFailure(committed) && committed.error.code).toBe("aborted");
	});

	test("transaction() commits a success and rolls back a failure", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");
		let kept = await db.transaction(async (tx) => {
			let inserted = await tx.query("insert into t values (1)");
			return isFailure(inserted) ? inserted : success("kept");
		});
		let undone = await db.transaction(async (tx) => {
			await tx.query("insert into t values (2)");
			return tx.query("insert into missing values (3)");
		});
		let rows = await db.query("select n from t");

		expect(isSuccess(kept) && kept.data).toBe("kept");
		expect(isFailure(undone) && undone.error.code).toBe("failed");
		expect(isSuccess(rows) && rows.data.rows).toEqual([{ n: 1 }]);
	});

	test("transaction() hands the callback a signal that aborts with the transaction", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");
		let controller = new AbortController();
		let seen: AbortSignal[] = [];
		let result = await db.transaction(
			async (tx, signal) => {
				seen.push(signal);
				await tx.query("insert into t values (1)");
				controller.abort();
				return tx.query("insert into t values (2)");
			},
			{ signal: controller.signal },
		);
		let rows = await db.query("select n from t");

		expect(seen[0]?.aborted).toBe(true);
		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(isSuccess(rows) && rows.data.rows).toEqual([]);
	});

	test("a transaction's signals combine where AbortSignal.any is missing, as on macOS 14.0 to 14.3", async () => {
		vi.spyOn(AbortSignal, "any").mockImplementation(() => {
			throw new TypeError("AbortSignal.any is not a function");
		});
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");
		let controller = new AbortController();
		let tx = await db.begin({ signal: controller.signal });
		if (!isSuccess(tx)) return expect.unreachable(tx.error.message);
		let call = new AbortController();
		let inserted = await tx.data.query("insert into t values (1)", [], { signal: call.signal });
		controller.abort();
		vi.restoreAllMocks();

		expect(isSuccess(inserted)).toBe(true);
		expect(tx.data.signal.aborted).toBe(true);
	});

	test("a transaction's signal aborts once it commits", async () => {
		STUB.native = stubNative(sqliteStubs());
		let tx = await sqlite.open("app").begin();
		if (!isSuccess(tx)) return expect.unreachable(tx.error.message);
		let before = tx.data.signal.aborted;
		await tx.data.commit();

		expect(before).toBe(false);
		expect(tx.data.signal.aborted).toBe(true);
	});

	test("transaction() rolls back and rethrows when the callback throws", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (n integer)");

		await expect(
			db.transaction(async (tx) => {
				await tx.query("insert into t values (1)");
				throw new Error("boom");
			}),
		).rejects.toThrow("boom");
		let rows = await db.query("select n from t");
		expect(isSuccess(rows) && rows.data.rows).toEqual([]);
	});

	test("a call with a signal carries a call id, and an aborted one stays in TypeScript", async () => {
		STUB.native = stubNative({ "sqlite.begin": { value: "tx1" }, "sqlite.rollback": {} });
		let controller = new AbortController();
		await sqlite.open("app").begin({ signal: controller.signal, timeout: 50 });
		controller.abort();
		let late = await sqlite.query("app", "select 1", [], { signal: controller.signal });

		expect(STUB.native.calls.map((entry) => entry.method)).toEqual(["begin", "rollback"]);
		expect(STUB.native.calls[0]?.args).toMatchObject({ database: "app", timeout: 50 });
		expect(STUB.native.calls[0]?.args).toHaveProperty("callId");
		expect(isFailure(late) && late.error.code).toBe("aborted");
	});

	test("path, close, remove and list reach the host", async () => {
		STUB.native = stubNative({
			"sqlite.path": { value: "/data/app.sqlite" },
			"sqlite.close": {},
			"sqlite.remove": {},
			"sqlite.list": { value: ["app", "cache"] },
		});
		let db = sqlite.open("app");
		let file = await db.path();
		await db.close();
		await sqlite.remove("app");
		let names = await sqlite.list();

		expect(isSuccess(file) && file.data).toBe("/data/app.sqlite");
		expect(isSuccess(names) && names.data).toEqual(["app", "cache"]);
		expect(STUB.native.calls.map((entry) => [entry.method, entry.args])).toEqual([
			["path", { database: "app" }],
			["close", { database: "app" }],
			["remove", { database: "app" }],
			["list", {}],
		]);
	});

	test("fails as unavailable outside the app", async () => {
		let result = await sqlite.open("app").query("select 1");

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});
