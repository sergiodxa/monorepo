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
import type { QueryResult, SqliteQueries, SqliteTransaction, SqliteValue } from "./macos/sqlite.js";

import { open } from "./macos/sqlite.js";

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

/** The rows and metadata the SQL compiler reads from one statement. */
interface StatementOutput<Row = Record<string, unknown>> {
	results: Row[];
	meta: { changes: number; last_row_id: number };
}

/** A statement the SQL compiler binds, then reads or runs. */
interface CompiledStatement {
	bind(...values: unknown[]): CompiledStatement;
	all<Row = Record<string, unknown>>(): Promise<StatementOutput<Row>>;
	run<Row = Record<string, unknown>>(): Promise<StatementOutput<Row>>;
}

/** The compiler's output shape for one query result. */
function output<Row>(result: QueryResult<Row>): StatementOutput<Row> {
	return {
		results: result.rows,
		meta: { changes: result.changes, last_row_id: result.lastInsertRowId },
	};
}

/** `sql` with `values` bound, running through `target` and rejecting on failure. */
function compiled(target: SqliteQueries, sql: string, values: SqliteValue[]): CompiledStatement {
	let read = async <Row>() => output(await settle(target.query<Row>(sql, values)));
	return {
		bind: (...next) => compiled(target, sql, next as SqliteValue[]),
		all: read,
		run: read,
	};
}

/** A data-table driver whose statements run through `target`, a database or a transaction. */
function driver(target: SqliteQueries, savepoints: boolean): DatabaseDriver {
	return createD1DatabaseAdapter(
		{
			prepare: (sql) => compiled(target, sql, []),
			exec: (sql) => settle(target.exec(sql)),
		},
		{ capabilities: { savepoints } },
	);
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
	let database = open(name);
	let base = driver(database, true);
	let scopes = new Map<string, { tx: SqliteTransaction; driver: DatabaseDriver }>();

	/** The open transaction behind `token`; a token that already ended rejects. */
	function scope(token: TransactionToken) {
		let found = scopes.get(token.id);
		return found === undefined
			? Promise.reject(new Error(`Transaction ${token.id} already ended.`))
			: Promise.resolve(found);
	}

	/** The driver whose statements run inside `token`, or outside any transaction. */
	async function scoped(token: TransactionToken | undefined): Promise<DatabaseDriver> {
		return token === undefined ? base : (await scope(token)).driver;
	}

	/** Runs `sql` inside `token`'s transaction. */
	async function inside(token: TransactionToken, sql: string): Promise<void> {
		await settle((await scope(token)).tx.exec(sql));
	}

	/** Ends `token`'s transaction, forgetting it first so later statements reject at once. */
	async function end(token: TransactionToken, commit: boolean): Promise<void> {
		let { tx } = await scope(token);
		scopes.delete(token.id);
		await settle(commit ? tx.commit() : tx.rollback());
	}

	return {
		...base,
		execute: async (request) => (await scoped(request.transaction)).execute(request),
		executeScript: async (sql, token) => (await scoped(token)).executeScript(sql),
		hasTable: async (table, token) => (await scoped(token)).hasTable(table),
		hasColumn: async (table, column, token) => (await scoped(token)).hasColumn(table, column),
		async beginTransaction() {
			let timeout = options.transactionTimeout;
			let tx = await settle(database.begin(timeout === undefined ? {} : { timeout }));
			scopes.set(tx.id, { tx, driver: driver(tx, false) });
			return { id: tx.id };
		},
		commitTransaction: (token) => end(token, true),
		rollbackTransaction: (token) => end(token, false),
		createSavepoint: (token, savepoint) => inside(token, `savepoint ${quoted(savepoint)}`),
		rollbackToSavepoint: (token, savepoint) =>
			inside(token, `rollback to savepoint ${quoted(savepoint)}`),
		releaseSavepoint: (token, savepoint) => inside(token, `release savepoint ${quoted(savepoint)}`),
	};
}
