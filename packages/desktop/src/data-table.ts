/**
 * `remix/data-table` over the SQLite databases the macOS host keeps: a driver that compiles
 * queries to SQLite SQL and runs them through the `sqlite` native module, so models,
 * queries, migrations and atomic transactions written for data-table run inside the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type { DatabaseDriver, TransactionToken } from "remix/data-table";

import { createD1DatabaseAdapter } from "@sdxc/data-table-d1";
import { isFailure } from "@sdxc/result";

import type { NativeError } from "./macos/call.js";

import { begin, commit, open, query, rollback } from "./macos/sqlite.js";

/** How the adapter holds transactions. */
export interface SqliteAdapterOptions {
	/**
	 * Milliseconds a transaction may sit without a statement before the host rolls it back.
	 *
	 * @default 15000
	 */
	transactionTimeout?: number;
}

/** `result`'s value, or a rejection with its error, as the driver contract expects. */
async function settle<T>(result: Promise<Result<T, NativeError>>): Promise<T> {
	let settled = await result;
	return isFailure(settled) ? Promise.reject(settled.error) : settled.data;
}

/** `name` as a quoted SQLite identifier, for savepoint names. */
function quoted(name: string): string {
	return `"${name.replaceAll('"', '""')}"`;
}

/**
 * A `remix/data-table` driver for the database `name`, a file in the app's Application
 * Support folder. `db.transaction()` holds the database: its statements commit together
 * or roll back together, nested scopes use savepoints, and other callers wait for the end.
 *
 * @example let db = new Database(createSqliteDatabaseAdapter("notes")); await db.migrate(MIGRATIONS);
 */
export function createSqliteDatabaseAdapter(
	name: string,
	options: SqliteAdapterOptions = {},
): DatabaseDriver {
	let base = createD1DatabaseAdapter(open(name), { capabilities: { savepoints: true } });
	let scopes = new Map<string, DatabaseDriver>();

	/** The driver whose statements run inside `token`, or outside any transaction. */
	function scoped(token: TransactionToken | undefined): Promise<DatabaseDriver> {
		if (token === undefined) return Promise.resolve(base);
		let driver = scopes.get(token.id);
		return driver === undefined
			? Promise.reject(new Error(`Transaction ${token.id} already ended.`))
			: Promise.resolve(driver);
	}

	/** Runs `sql` inside `token`'s transaction. */
	async function inside(token: TransactionToken, sql: string): Promise<void> {
		await scoped(token);
		await settle(query(name, sql, [], token.id));
	}

	return {
		...base,
		execute: async (request) => (await scoped(request.transaction)).execute(request),
		executeScript: async (sql, token) => (await scoped(token)).executeScript(sql),
		hasTable: async (table, token) => (await scoped(token)).hasTable(table),
		hasColumn: async (table, column, token) => (await scoped(token)).hasColumn(table, column),
		async beginTransaction() {
			let timeout = options.transactionTimeout;
			let id = await settle(begin(name, timeout === undefined ? {} : { timeout }));
			scopes.set(id, createD1DatabaseAdapter(open(name, { transaction: id })));
			return { id };
		},
		async commitTransaction(token) {
			await scoped(token);
			scopes.delete(token.id);
			await settle(commit(name, token.id));
		},
		async rollbackTransaction(token) {
			await scoped(token);
			scopes.delete(token.id);
			await settle(rollback(name, token.id));
		},
		createSavepoint: (token, savepoint) => inside(token, `savepoint ${quoted(savepoint)}`),
		rollbackToSavepoint: (token, savepoint) =>
			inside(token, `rollback to savepoint ${quoted(savepoint)}`),
		releaseSavepoint: (token, savepoint) => inside(token, `release savepoint ${quoted(savepoint)}`),
	};
}
