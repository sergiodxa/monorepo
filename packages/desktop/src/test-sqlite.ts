/**
 * Stubs for the `sqlite` native module backed by in-memory `node:sqlite` databases, so a
 * test runs an app's real SQL, data-table queries, migrations and rollbacks without the app.
 * Merge them into `stubNative()`; each call to `sqliteStubs()` starts with empty databases.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DatabaseSync } from "node:sqlite";

import type { NativeStubs, StubAnswer } from "./test.js";

import { base64ToBuffer, bytesToBase64 } from "./base64.js";

/** A value as it crosses the bridge: bytes as base64 under `blob`, big integers as text. */
type WireValue = null | number | string | boolean | { blob: string } | { bigint: string };

/** `value` as `node:sqlite` binds it. */
function bindable(value: WireValue): null | number | bigint | string | Uint8Array {
	if (value === null || typeof value === "number" || typeof value === "string") return value;
	if (typeof value === "boolean") return value ? 1 : 0;
	if ("bigint" in value) return BigInt(value.bigint);
	return new Uint8Array(base64ToBuffer(value.blob));
}

/** An integer as the host answers it: a number when exact, else `{ bigint: digits }`. */
function wireInteger(value: bigint): number | { bigint: string } {
	let number = Number(value);
	return Number.isSafeInteger(number) ? number : { bigint: value.toString() };
}

/** A row as the host answers it, with bytes as `{ blob }` and inexact integers as `{ bigint }`. */
function wireRow(row: Record<string, unknown>): Record<string, unknown> {
	let wire: Record<string, unknown> = {};
	for (let [column, value] of Object.entries(row)) {
		if (value instanceof Uint8Array) wire[column] = { blob: bytesToBase64(value) };
		else wire[column] = typeof value === "bigint" ? wireInteger(value) : value;
	}
	return wire;
}

/** Runs one statement the way the host does, answering its rows and what it changed. */
function run(db: DatabaseSync, sql: string, values: WireValue[]) {
	let statement = db.prepare(sql);
	statement.setReadBigInts(true);
	let rows = statement.all(...values.map(bindable)) as Record<string, unknown>[];
	let meta = db.prepare("select changes() as changes, last_insert_rowid() as lastRowId").get() as {
		changes: number;
		lastRowId: number;
	};
	return {
		results: rows.map(wireRow),
		changes: meta.changes,
		lastRowId: meta.lastRowId,
		duration: 0,
	};
}

/** The host's answer for a statement naming a transaction that already ended. */
const ENDED: StubAnswer = {
	error: {
		code: "ended",
		message: "The transaction already ended: committed, rolled back or timed out.",
	},
};

/** The host's idle limit for a transaction, in milliseconds. */
const DEFAULT_TIMEOUT = 15_000;

/** A failure the way the host reports it: `constraint` for a violated constraint. */
function failed(error: unknown): StubAnswer {
	let message = error instanceof Error ? error.message : String(error);
	return { error: { code: message.includes("constraint") ? "constraint" : "failed", message } };
}

/** The transaction holding one database, and the calls waiting for it to end. */
interface Hold {
	id: string;
	timeout: number;
	timer: ReturnType<typeof setTimeout> | undefined;
}

/**
 * `sqlite.*` stubs over fresh in-memory databases, one per name. Transactions behave as
 * the host's do: calls outside a held database wait for its commit or rollback, an idle
 * transaction rolls back after its timeout, and `remove` starts a name over empty.
 *
 * @example let native = stubNative({ ...sqliteStubs() });
 */
export function sqliteStubs(): NativeStubs {
	let databases = new Map<string, DatabaseSync>();
	let holds = new Map<string, Hold>();
	let waiting = new Map<string, (() => void)[]>();
	let counter = 0;

	function database(args: Record<string, unknown>): DatabaseSync {
		let name = String(args.database);
		let db = databases.get(name) ?? new DatabaseSync(":memory:");
		databases.set(name, db);
		return db;
	}

	/** Restarts `hold`'s idle timer, which rolls it back when it fires. */
	function touch(name: string, hold: Hold): void {
		clearTimeout(hold.timer);
		hold.timer = setTimeout(() => finish(name, hold.id, "ROLLBACK"), hold.timeout);
		hold.timer.unref?.();
	}

	/** Ends the transaction holding `name` and lets the waiting calls in, oldest first. */
	function finish(name: string, id: string, statement: "COMMIT" | "ROLLBACK"): void {
		let hold = holds.get(name);
		if (hold?.id !== id) return;
		clearTimeout(hold.timer);
		holds.delete(name);
		let db = databases.get(name);
		try {
			db?.exec(statement);
		} catch (error) {
			db?.exec("ROLLBACK");
			throw error;
		} finally {
			let queued = waiting.get(name) ?? [];
			waiting.set(name, []);
			for (let next of queued) next();
		}
	}

	/** Runs `body` once the call may touch its database, as the host admits calls. */
	function admitted(
		body: (args: Record<string, unknown>) => unknown,
	): (args: Record<string, unknown>) => StubAnswer | Promise<StubAnswer> {
		let attempt = (args: Record<string, unknown>): StubAnswer | Promise<StubAnswer> => {
			let name = String(args.database);
			let hold = holds.get(name);
			let transaction = args.transaction as string | undefined;
			if (transaction !== undefined) {
				if (hold?.id !== transaction) return ENDED;
				touch(name, hold);
			} else if (hold !== undefined) {
				return new Promise((resolve) => {
					let queue = waiting.get(name) ?? [];
					queue.push(() => resolve(attempt(args)));
					waiting.set(name, queue);
				});
			}
			try {
				return { value: body(args) };
			} catch (error) {
				return failed(error);
			}
		};
		return attempt;
	}

	return {
		"sqlite.query": admitted((args) =>
			run(database(args), String(args.sql), (args.values as WireValue[] | undefined) ?? []),
		),
		"sqlite.exec": admitted((args) => {
			database(args).exec(String(args.sql));
			return null;
		}),
		"sqlite.batch": admitted((args) => {
			let db = database(args);
			let statements = args.statements as { sql: string; values?: WireValue[] }[];
			let nested = args.transaction !== undefined;
			db.exec(nested ? "SAVEPOINT batch" : "BEGIN");
			try {
				let results = statements.map((statement) => run(db, statement.sql, statement.values ?? []));
				db.exec(nested ? "RELEASE batch" : "COMMIT");
				return results;
			} catch (error) {
				db.exec(nested ? "ROLLBACK TO batch; RELEASE batch" : "ROLLBACK");
				throw error;
			}
		}),
		"sqlite.begin": admitted((args) => {
			let name = String(args.database);
			database(args).exec("BEGIN IMMEDIATE");
			counter += 1;
			let hold: Hold = {
				id: `tx${counter}`,
				timeout: typeof args.timeout === "number" ? args.timeout : DEFAULT_TIMEOUT,
				timer: undefined,
			};
			holds.set(name, hold);
			touch(name, hold);
			return hold.id;
		}),
		"sqlite.commit": admitted((args) => {
			finish(String(args.database), String(args.transaction), "COMMIT");
			return null;
		}),
		"sqlite.rollback": admitted((args) => {
			finish(String(args.database), String(args.transaction), "ROLLBACK");
			return null;
		}),
		"sqlite.close": { value: null },
		"sqlite.path": (args) => ({ value: `/memory/${String(args.database)}.sqlite` }),
		"sqlite.remove": admitted((args) => {
			let name = String(args.database);
			databases.get(name)?.close();
			databases.delete(name);
			return null;
		}),
		"sqlite.list": () => ({ value: [...databases.keys()].sort() }),
		"sqlite.cancel": { value: null },
	};
}
