/**
 * The `sqlite` module's calls: values cross with bytes as base64, rows come back with
 * blobs decoded, a batch is one call, and the D1-shaped database rejects on failure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sqliteStubs } from "../test-sqlite.js";
import { stubNative } from "../test.js";

import * as sqlite from "./sqlite.js";

/** The stub the running test installed. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("sqlite", () => {
	test("sends bytes, dates and booleans in a form Swift binds", async () => {
		STUB.native = stubNative({
			"sqlite.query": { value: { results: [], changes: 1, lastRowId: 1, duration: 0 } },
		});
		await sqlite.query("app", "insert into t values (?, ?, ?, ?)", [
			new Uint8Array([1, 2, 3]),
			true,
			null,
			"text",
		]);

		expect(STUB.native.calls[0]).toEqual({
			module: "sqlite",
			method: "query",
			args: {
				database: "app",
				sql: "insert into t values (?, ?, ?, ?)",
				values: [{ blob: "AQID" }, true, null, "text"],
			},
		});
	});

	test("round-trips a blob and reports changes and the last rowid", async () => {
		STUB.native = stubNative(sqliteStubs());
		await sqlite.exec("app", "create table files (id integer primary key, data blob)");
		let inserted = await sqlite.query("app", "insert into files (data) values (?)", [
			new Uint8Array([9, 8, 7]),
		]);
		let read = await sqlite.query<{ data: Uint8Array }>("app", "select data from files");

		expect(isSuccess(inserted) && inserted.data).toMatchObject({ changes: 1, lastRowId: 1 });
		expect(isSuccess(read) && read.data.results[0]?.data).toEqual(new Uint8Array([9, 8, 7]));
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
		expect(isSuccess(count) && count.data.results[0]?.n).toBe(0);
	});

	test("open() answers D1's shapes and rejects with the native error", async () => {
		STUB.native = stubNative(sqliteStubs());
		let db = sqlite.open("app");
		await db.exec("create table t (id integer primary key, name text)");
		let run = await db.prepare("insert into t (name) values (?)").bind("one").run();
		let first = await db.prepare("select name from t where id = ?").bind(1).first<string>("name");
		let [batched] = await db.batch([db.prepare("select count(*) as n from t")]);

		expect(run.meta).toMatchObject({ changes: 1, last_row_id: 1 });
		expect(first).toBe("one");
		expect(batched?.results).toEqual([{ n: 1 }]);
		await expect(db.prepare("select * from missing").all()).rejects.toMatchObject({
			code: "failed",
		});
	});

	test("a rolled-back transaction leaves nothing behind", async () => {
		STUB.native = stubNative(sqliteStubs());
		await sqlite.exec("app", "create table t (n integer)");
		let tx = await sqlite.begin("app");
		let id = isSuccess(tx) ? tx.data : "";
		await sqlite.query("app", "insert into t values (?)", [1], id);
		await sqlite.rollback("app", id);
		let after = await sqlite.query("app", "select count(*) as count from t");

		expect(STUB.native.calls[1]).toMatchObject({ method: "begin", args: { database: "app" } });
		expect(STUB.native.calls[2]?.args).toMatchObject({ transaction: id });
		expect(isSuccess(after) && after.data.results).toEqual([{ count: 0 }]);
	});

	test("calls outside a transaction wait for it to commit", async () => {
		STUB.native = stubNative(sqliteStubs());
		await sqlite.exec("app", "create table t (n integer)");
		let tx = await sqlite.begin("app");
		let id = isSuccess(tx) ? tx.data : "";
		let outside = sqlite.query("app", "select count(*) as count from t");
		await sqlite.query("app", "insert into t values (?)", [1], id);
		await sqlite.commit("app", id);
		let read = await outside;

		expect(isSuccess(read) && read.data.results).toEqual([{ count: 1 }]);
	});

	test("a statement in an ended transaction fails with ended", async () => {
		STUB.native = stubNative(sqliteStubs());
		let tx = await sqlite.begin("app");
		let id = isSuccess(tx) ? tx.data : "";
		await sqlite.commit("app", id);
		let late = await sqlite.query("app", "select 1", [], id);

		expect(isFailure(late) && late.error.code).toBe("ended");
	});

	test("an idle transaction rolls back after its timeout", async () => {
		STUB.native = stubNative(sqliteStubs());
		await sqlite.exec("app", "create table t (n integer)");
		let tx = await sqlite.begin("app", { timeout: 10 });
		let id = isSuccess(tx) ? tx.data : "";
		await sqlite.query("app", "insert into t values (1)", [], id);
		let after = await sqlite.query("app", "select count(*) as count from t");

		expect(isSuccess(after) && after.data.results).toEqual([{ count: 0 }]);
		expect(STUB.native.calls[1]?.args).toEqual({ database: "app", timeout: 10 });
	});

	test("open() with a transaction runs its statements inside it", async () => {
		STUB.native = stubNative(sqliteStubs());
		await sqlite.exec("app", "create table t (n integer)");
		let tx = await sqlite.begin("app");
		let id = isSuccess(tx) ? tx.data : "";
		let db = sqlite.open("app", { transaction: id });
		await db.prepare("insert into t values (?)").bind(2).run();
		await db.batch([db.prepare("insert into t values (3)")]);

		expect(await db.prepare("select count(*) as count from t").first("count")).toBe(2);
		await sqlite.rollback("app", id);
		expect(await sqlite.open("app").prepare("select count(*) as count from t").first("count")).toBe(
			0,
		);
	});

	test("fails as unavailable outside the app", async () => {
		let result = await sqlite.query("app", "select 1");

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});
