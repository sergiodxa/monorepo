/**
 * SQLite databases the host keeps in the app's Application Support folder, one file per
 * name, run off the main thread one statement at a time. `open(name)` binds every call to
 * one database, `begin()` holds it for a transaction, and the one-off functions take a name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";

import { call, NativeError } from "./call.js";

/**
 * A value SQLite stores. Booleans go in as 0 or 1, a `Date` as ISO text, bytes as a blob,
 * and an integer column outside ±2^53 reads back as a `bigint`.
 */
export type SqliteValue = null | number | bigint | string | boolean | Uint8Array | Date;

/** One statement's rows and what it changed. */
export interface QueryResult<Row = Record<string, unknown>> {
	rows: Row[];
	/** Rows the statement inserted, updated or deleted. */
	changes: number;
	/** The rowid of the last insert on this database. */
	lastInsertRowId: number;
}

/** One statement of a batch. */
export interface BatchStatement {
	sql: string;
	values?: readonly SqliteValue[];
}

/** How a call that may wait for a held database can be given up. */
export interface SqliteCallOptions {
	/** Aborting a call still waiting for another transaction fails it with `aborted`. */
	signal?: AbortSignal;
}

/** How long a transaction may sit idle, and the signal that ends it. */
export interface BeginOptions {
	/**
	 * Aborting it while `begin` waits gives up the wait; aborting it later rolls the
	 * transaction back, and every call through it then fails with `aborted`.
	 */
	signal?: AbortSignal;
	/**
	 * Milliseconds without a statement before the host rolls the transaction back.
	 *
	 * @default 15000
	 */
	timeout?: number;
}

/** The statements a database and a transaction both run, with the same failures. */
export interface SqliteQueries {
	/**
	 * Runs one statement with `values` bound to its `?` placeholders, in order. Fails with
	 * `invalid` for a value count that does not match, `constraint` for a violated constraint,
	 * `ended` inside a finished transaction, else `failed`.
	 */
	query<Row = Record<string, unknown>>(
		sql: string,
		values?: readonly SqliteValue[],
		options?: SqliteCallOptions,
	): Promise<Result<QueryResult<Row>, NativeError>>;
	/** Runs `sql`, which may hold several statements separated by `;`, such as a migration. */
	exec(sql: string, options?: SqliteCallOptions): Promise<Result<void, NativeError>>;
	/** Runs every statement atomically: all of them apply, or none do. */
	batch(
		statements: readonly BatchStatement[],
		options?: SqliteCallOptions,
	): Promise<Result<QueryResult[], NativeError>>;
}

/**
 * A transaction holding its database: its statements see each other's writes and calls from
 * outside wait until it ends. The host rolls it back after its idle timeout or a server
 * bundle reload, after which every call fails with `ended`; after its signal aborts, `aborted`.
 */
export interface SqliteTransaction extends SqliteQueries {
	readonly id: string;
	/**
	 * Aborts when the transaction ends, by commit, rollback or its `begin` signal, so work
	 * done for it stops with it.
	 */
	readonly signal: AbortSignal;
	/** Applies every write; a failed commit rolls them all back. */
	commit(): Promise<Result<void, NativeError>>;
	rollback(): Promise<Result<void, NativeError>>;
}

/** The database `name` with every call bound to it. */
export interface SqliteDatabase extends SqliteQueries {
	readonly name: string;
	/**
	 * Starts a transaction, waiting while another one holds the database. Its `signal` gives up
	 * the wait, or rolls the transaction back once it started.
	 *
	 * @example let tx = await db.begin(); if (isSuccess(tx)) { await tx.data.query(sql, values); await tx.data.commit(); }
	 */
	begin(options?: BeginOptions): Promise<Result<SqliteTransaction, NativeError>>;
	/**
	 * Runs `callback` in a transaction: a success commits it, and a failure, a throw or an abort
	 * of `options.signal` rolls it back. The callback's `signal` aborts when the transaction ends.
	 *
	 * @example await db.transaction(async (tx, signal) => tx.query("delete from notes where id = ?", [id], { signal }));
	 */
	transaction<Value, Failure extends Error = NativeError>(
		callback: (
			tx: SqliteTransaction,
			signal: AbortSignal,
		) => Promise<Result<Value, Failure | NativeError>>,
		options?: BeginOptions,
	): Promise<Result<Value, Failure | NativeError>>;
	/** The file on disk, made on demand, for a backup or `showInFinder`. */
	path(): Promise<Result<string, NativeError>>;
	/** Closes the connection; the next call opens it again. */
	close(): Promise<Result<void, NativeError>>;
	/** Deletes the file with its WAL and shared-memory files; the next call starts it empty. */
	remove(): Promise<Result<void, NativeError>>;
}

/** A value as it crosses to Swift: bytes as base64 under `blob`, big integers as text. */
type WireValue = null | number | string | boolean | { blob: string } | { bigint: string };

/** A query result as Swift answers it. */
interface WireResult {
	results: Record<string, unknown>[];
	changes: number;
	lastRowId: number;
}

/** `value` ready for the bridge; `undefined` and a `Date` become `null` and ISO text. */
function encodeValue(value: unknown): WireValue {
	if (value === undefined || value === null) return null;
	if (value instanceof Uint8Array) return { blob: bytesToBase64(value) };
	if (value instanceof Date) return value.toISOString();
	if (typeof value === "bigint") return { bigint: value.toString() };
	return value as WireValue;
}

/** Whether `value` is the one-key object Swift sends for `key`. */
function isWire<Key extends string>(value: unknown, key: Key): value is Record<Key, string> {
	return (
		typeof value === "object" &&
		value !== null &&
		Object.keys(value).length === 1 &&
		typeof Reflect.get(value, key) === "string"
	);
}

/** `row` with every blob turned back into bytes and every big integer into a `bigint`. */
function decodeRow(row: Record<string, unknown>): Record<string, unknown> {
	let decoded: Record<string, unknown> = {};
	for (let [column, value] of Object.entries(row)) {
		if (isWire(value, "blob")) decoded[column] = new Uint8Array(base64ToBuffer(value.blob));
		else if (isWire(value, "bigint")) decoded[column] = BigInt(value.bigint);
		else decoded[column] = value;
	}
	return decoded;
}

/** A query result from the bridge, with its rows decoded. */
function decodeResult<Row>(result: WireResult): QueryResult<Row> {
	return {
		rows: result.results.map(decodeRow) as Row[],
		changes: result.changes,
		lastInsertRowId: result.lastRowId,
	};
}

/** Where a call runs: a database, inside one of its transactions when one is given. */
interface Target {
	database: string;
	transaction?: string;
}

/** The bridge arguments that name `target`. */
function targetArgs(target: Target): Record<string, unknown> {
	return target.transaction === undefined
		? { database: target.database }
		: { database: target.database, transaction: target.transaction };
}

/** The signal a call stops on: its own, its transaction's, or the first of both to abort. */
function either(
	own: AbortSignal | undefined,
	scope: AbortSignal | undefined,
): AbortSignal | undefined {
	if (own === undefined || scope === undefined) return own ?? scope;
	return firstOf(own, scope);
}

/**
 * A signal that aborts with the reason of whichever of `a` or `b` aborts first, built from a
 * controller so it runs on the WebKit of every supported macOS, 14.0 included.
 */
function firstOf(a: AbortSignal, b: AbortSignal): AbortSignal {
	let combined = new AbortController();
	for (let source of [a, b]) {
		if (source.aborted) {
			combined.abort(source.reason);
			break;
		}
		source.addEventListener("abort", () => combined.abort(source.reason), {
			once: true,
			signal: combined.signal,
		});
	}
	return combined.signal;
}

/** The statements, bound to `target`, each stopping on `scope` as well as its own signal. */
function queries(target: Target, scope?: AbortSignal): SqliteQueries {
	return {
		async query<Row>(
			sql: string,
			values: readonly SqliteValue[] = [],
			options: SqliteCallOptions = {},
		) {
			let result = await call<WireResult>(
				"sqlite",
				"query",
				{ ...targetArgs(target), sql, values: values.map(encodeValue) },
				{ signal: either(options.signal, scope) },
			);
			return isFailure(result) ? result : success(decodeResult<Row>(result.data));
		},
		exec: (sql, options = {}) =>
			call(
				"sqlite",
				"exec",
				{ ...targetArgs(target), sql },
				{ signal: either(options.signal, scope) },
			),
		async batch(statements, options = {}) {
			let sent = statements.map((statement) => ({
				sql: statement.sql,
				values: (statement.values ?? []).map(encodeValue),
			}));
			let result = await call<WireResult[]>(
				"sqlite",
				"batch",
				{ ...targetArgs(target), statements: sent },
				{ signal: either(options.signal, scope) },
			);
			return isFailure(result) ? result : success(result.data.map((entry) => decodeResult(entry)));
		},
	};
}

/**
 * The transaction `id` on `database`. An abort of `signal` rolls it back on the host at once,
 * so the database frees without waiting for the idle timeout.
 */
function transaction(database: string, id: string, signal?: AbortSignal): SqliteTransaction {
	let args = { database, transaction: id };
	let ended = new AbortController();
	let rollback = () => call("sqlite", "rollback", args);
	let onAbort = () => void rollback();
	if (signal?.aborted) onAbort();
	else signal?.addEventListener("abort", onAbort, { once: true });

	/** Ends the transaction with `method`, unless its signal already rolled it back. */
	async function end(method: "commit" | "rollback"): Promise<Result<void, NativeError>> {
		signal?.removeEventListener("abort", onAbort);
		if (signal?.aborted) {
			ended.abort(signal.reason);
			return failure(
				new NativeError("aborted", `sqlite.${method} after the transaction was aborted.`),
			);
		}
		let result = await (method === "commit" ? call("sqlite", "commit", args) : rollback());
		ended.abort();
		return result;
	}

	return {
		id,
		signal: signal === undefined ? ended.signal : firstOf(signal, ended.signal),
		...queries(args, signal),
		commit: () => end("commit"),
		rollback: () => end("rollback"),
	};
}

/**
 * The database `name`, a file in the app's Application Support folder made on the first
 * call. Names are letters, digits, `.`, `-` and `_`; any other fails every call with `invalid`.
 *
 * @example let db = sqlite.open("notes"); let rows = await db.query<Note>("select * from notes where id = ?", [1]);
 */
export function open(name: string): SqliteDatabase {
	/** Starts a transaction on `name`. */
	async function begin(options: BeginOptions = {}) {
		let { signal, ...rest } = options;
		let id = await call<string>("sqlite", "begin", { database: name, ...rest }, { signal });
		return isFailure(id) ? id : success(transaction(name, id.data, signal));
	}

	return {
		name,
		...queries({ database: name }),
		begin,
		async transaction(callback, options) {
			let begun = await begin(options);
			if (isFailure(begun)) return begun;
			let tx = begun.data;
			let outcome = await callback(tx, tx.signal).catch(async (error: unknown) => {
				await tx.rollback();
				return Promise.reject(error);
			});
			if (isFailure(outcome)) {
				await tx.rollback();
				return outcome;
			}
			let committed = await tx.commit();
			return isFailure(committed) ? committed : outcome;
		},
		path: () => call<string>("sqlite", "path", { database: name }),
		close: () => call("sqlite", "close", { database: name }),
		remove: () => call("sqlite", "remove", { database: name }),
	};
}

/** Runs one statement on `database`; {@link SqliteQueries.query} on an opened one. */
export function query<Row = Record<string, unknown>>(
	database: string,
	sql: string,
	values?: readonly SqliteValue[],
	options?: SqliteCallOptions,
): Promise<Result<QueryResult<Row>, NativeError>> {
	return open(database).query<Row>(sql, values, options);
}

/** Runs a script on `database`; {@link SqliteQueries.exec} on an opened one. */
export function exec(
	database: string,
	sql: string,
	options?: SqliteCallOptions,
): Promise<Result<void, NativeError>> {
	return open(database).exec(sql, options);
}

/** Runs statements atomically on `database`; {@link SqliteQueries.batch} on an opened one. */
export function batch(
	database: string,
	statements: readonly BatchStatement[],
	options?: SqliteCallOptions,
): Promise<Result<QueryResult[], NativeError>> {
	return open(database).batch(statements, options);
}

/** The file of `database`, made on demand. */
export function path(database: string): Promise<Result<string, NativeError>> {
	return open(database).path();
}

/** Closes the connection to `database`; the next call opens it again. */
export function close(database: string): Promise<Result<void, NativeError>> {
	return open(database).close();
}

/** Deletes `database`, waiting for a transaction holding it to end. */
export function remove(database: string): Promise<Result<void, NativeError>> {
	return open(database).remove();
}

/** The names of the databases the app has made, sorted. */
export function list(): Promise<Result<string[], NativeError>> {
	return call<string[]>("sqlite", "list");
}
