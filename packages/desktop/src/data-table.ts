/**
 * `remix/data-table` over the SQLite databases the macOS host keeps: a driver that compiles
 * queries to SQLite SQL and runs them through the `sqlite` native module, so models,
 * queries, migrations and atomic transactions written for data-table run inside the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type {
	DataManipulationOperation,
	DataManipulationResult,
	DatabaseDriver,
	TransactionToken,
} from "remix/data-table";

import { isFailure } from "@sdxc/result";
import { getTablePrimaryKey } from "remix/data-table";

import type { NativeError } from "./macos/call.js";
import type { QueryResult, SqliteQueries, SqliteTransaction, SqliteValue } from "./macos/sqlite.js";

import {
	compile,
	decodeRows,
	encodeOperation,
	isWrite,
	quoteIdentifier,
} from "./data-table-sql.js";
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

/**
 * The id of the row an insert or upsert wrote, for a table with a one-column primary key:
 * the key of the last row it returned, else SQLite's last insert rowid.
 */
function insertId(operation: DataManipulationOperation, result: QueryResult): unknown {
	if (
		operation.kind !== "insert" &&
		operation.kind !== "insertMany" &&
		operation.kind !== "upsert"
	) {
		return undefined;
	}
	let [key, ...rest] = getTablePrimaryKey(operation.table);
	if (key === undefined || rest.length > 0) return undefined;
	return result.rows.at(-1)?.[key] ?? result.lastInsertRowId;
}

/**
 * The driver's answer for `operation`: rows for a read, a write with `returning` or raw SQL,
 * and SQLite's changed-row count for every write and raw statement.
 */
function shape(operation: DataManipulationOperation, result: QueryResult): DataManipulationResult {
	if (operation.kind === "raw") return { rows: result.rows, affectedRows: result.changes };
	if (!isWrite(operation)) return { rows: decodeRows(operation, result.rows) };
	return {
		rows: operation.returning ? decodeRows(operation, result.rows) : undefined,
		affectedRows: result.changes,
		insertId: insertId(operation, result),
	};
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
	let transactions = new Map<string, SqliteTransaction>();

	/** Where `token`'s statements run: its transaction, or the database outside any. */
	function target(token: TransactionToken | undefined): Promise<SqliteQueries> {
		if (token === undefined) return Promise.resolve(database);
		let tx = transactions.get(token.id);
		return tx === undefined
			? Promise.reject(new Error(`Transaction ${token.id} already ended.`))
			: Promise.resolve(tx);
	}

	/** Runs one statement through `token`'s target, rejecting with the native error. */
	async function run(
		token: TransactionToken | undefined,
		sql: string,
		values: readonly unknown[] = [],
	): Promise<QueryResult> {
		return settle((await target(token)).query(sql, values as SqliteValue[]));
	}

	/** Ends `token`'s transaction, forgetting it first so later statements reject at once. */
	async function end(token: TransactionToken, commit: boolean): Promise<void> {
		let tx = transactions.get(token.id);
		if (tx === undefined)
			return Promise.reject(new Error(`Transaction ${token.id} already ended.`));
		transactions.delete(token.id);
		await settle(commit ? tx.commit() : tx.rollback());
	}

	return {
		dialect: "sqlite",
		capabilities: {
			returning: true,
			savepoints: true,
			upsert: true,
			transactionalDdl: true,
			migrationLock: false,
		},
		async execute({ operation, transaction }) {
			if (operation.kind === "insertMany" && operation.values.length === 0) {
				return { affectedRows: 0, rows: operation.returning ? [] : undefined };
			}
			let statement = compile(encodeOperation(operation));
			return shape(operation, await run(transaction, statement.text, statement.values));
		},
		executeScript: async (sql, token) => settle((await target(token)).exec(sql)),
		async hasTable(table, token) {
			let schema = table.schema === undefined ? "" : `${quoteIdentifier(table.schema)}.`;
			let sql = `select 1 from ${schema}sqlite_master where type = 'table' and name = ? limit 1`;
			return (await run(token, sql, [table.name])).rows.length > 0;
		},
		async hasColumn(table, column, token) {
			let schema = table.schema === undefined ? "" : `${quoteIdentifier(table.schema)}.`;
			let { rows } = await run(token, `pragma ${schema}table_info(${quoteIdentifier(table.name)})`);
			return rows.some((row) => row.name === column);
		},
		async beginTransaction() {
			let timeout = options.transactionTimeout;
			let tx = await settle(database.begin(timeout === undefined ? {} : { timeout }));
			transactions.set(tx.id, tx);
			return { id: tx.id };
		},
		commitTransaction: (token) => end(token, true),
		rollbackTransaction: (token) => end(token, false),
		createSavepoint: async (token, savepoint) => {
			await run(token, `savepoint ${quoteIdentifier(savepoint)}`);
		},
		rollbackToSavepoint: async (token, savepoint) => {
			await run(token, `rollback to savepoint ${quoteIdentifier(savepoint)}`);
		},
		releaseSavepoint: async (token, savepoint) => {
			await run(token, `release savepoint ${quoteIdentifier(savepoint)}`);
		},
		/** Deletes the database file once no transaction holds it; the next statement starts it empty. */
		wipe: () => settle(database.remove()),
		close: () => settle(database.close()),
	};
}
