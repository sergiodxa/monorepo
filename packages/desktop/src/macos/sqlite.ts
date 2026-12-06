/**
 * SQLite databases the host keeps in the app's Application Support folder, one file per
 * name, run off the main thread one statement at a time. `begin()` holds a database for one
 * transaction, and `open()` answers a D1-shaped database for `@sdxc/desktop/data-table`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A value SQLite stores: booleans go in as 0 or 1, and bytes as a blob. */
export type SqliteValue = null | number | string | boolean | Uint8Array;

/** One statement's rows and what it changed. */
export interface QueryResult<Row = Record<string, unknown>> {
	results: Row[];
	/** Rows the statement inserted, updated or deleted. */
	changes: number;
	/** The rowid of the last insert on this database. */
	lastRowId: number;
	/** Milliseconds SQLite spent stepping the statement. */
	duration: number;
}

/** One statement of a {@link batch}. */
export interface BatchStatement {
	sql: string;
	values?: SqliteValue[];
}

/** A value as it crosses to Swift: bytes as base64 under `blob`. */
type WireValue = null | number | string | boolean | { blob: string };

/** `values` ready for the bridge; `undefined` and a `Date` become `null` and ISO text. */
function encode(values: readonly unknown[]): WireValue[] {
	return values.map((value) => {
		if (value === undefined || value === null) return null;
		if (value instanceof Uint8Array) return { blob: btoa(String.fromCharCode(...value)) };
		if (value instanceof Date) return value.toISOString();
		if (typeof value === "bigint") return Number(value);
		return value as WireValue;
	});
}

/** Whether `value` is a blob as Swift sends it. */
function isBlob(value: unknown): value is { blob: string } {
	return (
		typeof value === "object" &&
		value !== null &&
		Object.keys(value).length === 1 &&
		typeof Reflect.get(value, "blob") === "string"
	);
}

/** `row` with every blob turned back into bytes. */
function decodeRow(row: Record<string, unknown>): Record<string, unknown> {
	let decoded: Record<string, unknown> = {};
	for (let [column, value] of Object.entries(row)) {
		decoded[column] = isBlob(value)
			? Uint8Array.from(atob(value.blob), (char) => char.charCodeAt(0))
			: value;
	}
	return decoded;
}

/** A query result from the bridge, with its rows decoded. */
function decodeResult<Row>(result: QueryResult<Record<string, unknown>>): QueryResult<Row> {
	return { ...result, results: result.results.map(decodeRow) as Row[] };
}

/** The bridge arguments for `database`, inside `transaction` when one is given. */
function target(database: string, transaction: string | undefined): Record<string, unknown> {
	return transaction === undefined ? { database } : { database, transaction };
}

/**
 * Runs one statement with `values` bound to its `?` placeholders, in order, inside
 * `transaction` when given. Fails with `invalid` for a value count that does not match,
 * `constraint` for a violated constraint, `ended` for a finished transaction, else `failed`.
 */
export async function query<Row = Record<string, unknown>>(
	database: string,
	sql: string,
	values: readonly SqliteValue[] = [],
	transaction?: string,
): Promise<Result<QueryResult<Row>, NativeError>> {
	let result = await call<QueryResult<Record<string, unknown>>>("sqlite", "query", {
		...target(database, transaction),
		sql,
		values: encode(values),
	});
	return isFailure(result) ? result : success(decodeResult<Row>(result.data));
}

/** Runs `sql`, which may hold several statements separated by `;`, such as a migration. */
export async function exec(
	database: string,
	sql: string,
	transaction?: string,
): Promise<Result<void, NativeError>> {
	return call("sqlite", "exec", { ...target(database, transaction), sql });
}

/** Runs every statement atomically: all of them apply, or none do. */
export async function batch(
	database: string,
	statements: readonly BatchStatement[],
	transaction?: string,
): Promise<Result<QueryResult[], NativeError>> {
	let result = await call<QueryResult<Record<string, unknown>>[]>("sqlite", "batch", {
		...target(database, transaction),
		statements: statements.map((statement) => ({
			sql: statement.sql,
			values: encode(statement.values ?? []),
		})),
	});
	return isFailure(result) ? result : success(result.data.map((entry) => decodeResult(entry)));
}

/** How long a transaction may sit idle. */
export interface BeginOptions {
	/**
	 * Milliseconds without a statement before the host rolls the transaction back.
	 *
	 * @default 15000
	 */
	timeout?: number;
}

/**
 * Starts a transaction on `database` and answers its id, which `query`, `exec` and `batch`
 * take to run inside it. Calls without the id wait until it commits or rolls back, and the
 * host rolls it back after `timeout` idle or when the server bundle reloads.
 *
 * @example let tx = await sqlite.begin("notes"); if (isSuccess(tx)) await sqlite.query("notes", sql, [], tx.data);
 */
export async function begin(
	database: string,
	options: BeginOptions = {},
): Promise<Result<string, NativeError>> {
	return call<string>("sqlite", "begin", { database, ...options });
}

/** Commits `transaction`; a failed commit rolls it back. */
export async function commit(
	database: string,
	transaction: string,
): Promise<Result<void, NativeError>> {
	return call("sqlite", "commit", { database, transaction });
}

/** Undoes everything `transaction` changed. */
export async function rollback(
	database: string,
	transaction: string,
): Promise<Result<void, NativeError>> {
	return call("sqlite", "rollback", { database, transaction });
}

/** Closes the connection; the next call opens it again. */
export async function close(database: string): Promise<Result<void, NativeError>> {
	return call("sqlite", "close", { database });
}

/** The database's file on disk, made on demand, for a backup or `showInFinder`. */
export async function path(database: string): Promise<Result<string, NativeError>> {
	return call<string>("sqlite", "path", { database });
}

/** D1's metadata for one statement, as the data-table adapter reads it. */
export interface StatementMeta {
	changes: number;
	last_row_id: number;
	duration: number;
}

/** A prepared statement in D1's shape: bind values, then read rows or run it. Failures reject. */
export interface SqliteStatement {
	bind(...values: unknown[]): SqliteStatement;
	all<Row = Record<string, unknown>>(): Promise<{ results: Row[]; meta: StatementMeta }>;
	run<Row = Record<string, unknown>>(): Promise<{ results: Row[]; meta: StatementMeta }>;
	/** The first row, or one column of it, or `null` when there are no rows. */
	first<Row = Record<string, unknown>>(column?: string): Promise<Row | null>;
}

/** A database in D1's shape, for `remix/data-table` and code written against D1. */
export interface SqliteDatabase {
	prepare(sql: string): SqliteStatement;
	exec(sql: string): Promise<void>;
	batch(statements: SqliteStatement[]): Promise<{ results: unknown[]; meta: StatementMeta }[]>;
}

/** The SQL and values a statement carries, so {@link SqliteDatabase.batch} can send them together. */
const STATEMENTS = new WeakMap<SqliteStatement, BatchStatement>();

/** `result` or a rejection with its error, for the D1-shaped API, whose callers expect throws. */
function unwrap<T>(result: Result<T, NativeError>): Promise<T> {
	return isFailure(result) ? Promise.reject(result.error) : Promise.resolve(result.data);
}

/** D1's `{ results, meta }` for a query result. */
function d1Result<Row>(result: QueryResult<Row>): { results: Row[]; meta: StatementMeta } {
	return {
		results: result.results,
		meta: { changes: result.changes, last_row_id: result.lastRowId, duration: result.duration },
	};
}

/** Where a D1-shaped database sends its statements. */
interface Target {
	database: string;
	transaction: string | undefined;
}

/** A statement over `sql` with `values` bound. */
function statement(at: Target, sql: string, values: SqliteValue[]): SqliteStatement {
	let { database, transaction } = at;
	let prepared: SqliteStatement = {
		bind: (...next) => statement(at, sql, next as SqliteValue[]),
		all: async <Row>() =>
			d1Result(await unwrap(await query<Row>(database, sql, values, transaction))),
		run: async <Row>() =>
			d1Result(await unwrap(await query<Row>(database, sql, values, transaction))),
		async first<Row>(column?: string) {
			let read = await query<Record<string, unknown>>(database, sql, values, transaction);
			let [row] = (await unwrap(read)).results;
			if (row === undefined) return null;
			return (column === undefined ? row : (row[column] ?? null)) as Row;
		},
	};
	STATEMENTS.set(prepared, { sql, values });
	return prepared;
}

/** Which transaction a D1-shaped database runs in. */
export interface OpenOptions {
	/** An id from {@link begin}; every statement then runs inside that transaction. */
	transaction?: string;
}

/**
 * The database `name` in D1's shape. Every method rejects with a {@link NativeError} on
 * failure, as D1 does, which is what `remix/data-table` adapters expect.
 *
 * @example let db = sqlite.open("notes"); await db.prepare("select * from notes where id = ?").bind(1).first();
 */
export function open(name: string, options: OpenOptions = {}): SqliteDatabase {
	let at: Target = { database: name, transaction: options.transaction };
	return {
		prepare: (sql) => statement(at, sql, []),
		exec: async (sql) => unwrap(await exec(name, sql, options.transaction)),
		async batch(statements) {
			let sent: BatchStatement[] = [];
			for (let prepared of statements) {
				let known = STATEMENTS.get(prepared);
				if (known === undefined) {
					return Promise.reject(
						new Error("batch takes statements from this database's prepare()."),
					);
				}
				sent.push(known);
			}
			let results = await unwrap(await batch(name, sent, options.transaction));
			return results.map((result) => d1Result(result));
		},
	};
}
