/**
 * Files anywhere the user can reach, read and written off the main thread through a lazy
 * `file(path)` handle and `write(destination, data)`. Paths may start with `~`, binary data
 * is a `Uint8Array`, and a missing file fails with `not-found`, so it is a branch to take.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";

import { call, NativeError } from "./call.js";

/** How `write` lands on disk. */
export interface WriteOptions {
	/**
	 * Writes to a temporary file and moves it into place, so a reader never sees half a file.
	 *
	 * @default true
	 */
	atomic?: boolean;
	/**
	 * Creates the missing folders above the file first.
	 *
	 * @default true
	 */
	createPath?: boolean;
}

/** What `stat` reports about a file, folder or symbolic link, which it reads without following. */
export interface FileStat {
	/** In bytes. */
	size: number;
	created: Date;
	modified: Date;
	type: "file" | "directory" | "symlink";
}

/**
 * A reference to the file at a path. Creating one reads nothing, so it can point at a file
 * that does not exist yet; every method reads the disk when called.
 */
export interface NativeFile {
	/** The path the handle was created with, `~` kept as given. */
	readonly name: string;
	/** The file's UTF-8 text. Fails with `invalid` when the bytes are not UTF-8. */
	text(): Promise<Result<string, NativeError>>;
	/** The file's text parsed as JSON. Fails with `invalid` when it does not parse. */
	json(): Promise<Result<unknown, NativeError>>;
	bytes(): Promise<Result<Uint8Array, NativeError>>;
	/** Whether a file is at the path; a folder answers `false`. */
	exists(): Promise<Result<boolean, NativeError>>;
	stat(): Promise<Result<FileStat, NativeError>>;
	/** Replaces the file with `data`, as `write(file, data)` does, answering the bytes written. */
	write(
		data: string | Uint8Array | NativeFile,
		options?: WriteOptions,
	): Promise<Result<number, NativeError>>;
	/** Deletes the file. A folder fails with `invalid`; remove one with `rm`. */
	delete(): Promise<Result<void, NativeError>>;
}

/** The stat Swift sends, dates as ISO 8601. */
interface WireStat {
	size: number;
	created: string;
	modified: string;
	type: FileStat["type"];
}

/**
 * A handle on the file at `path`, read and written through its methods.
 *
 * @example let notes = files.file("~/Documents/notes.md"); let text = await notes.text();
 */
export function file(path: string): NativeFile {
	return {
		name: path,
		text: () => call<string>("files", "readText", { path }),
		json: () => readJSON(path),
		bytes: () => readBytes(path),
		exists: () => call<boolean>("files", "exists", { path }),
		stat: () => stat(path),
		write: (data, options) => write(path, data, options),
		delete: () => call("files", "rm", { path, recursive: false, force: false }),
	};
}

/**
 * Writes `data` to `destination`, replacing what is there, and answers the bytes written.
 * Text is written as UTF-8; another file's handle copies that file.
 *
 * @example await files.write("~/Documents/notes.md", "# Notes");
 * @example await files.write("~/Desktop/copy.png", files.file("~/Desktop/shot.png"));
 */
export async function write(
	destination: string | NativeFile,
	data: string | Uint8Array | NativeFile,
	options: WriteOptions = {},
): Promise<Result<number, NativeError>> {
	let path = typeof destination === "string" ? destination : destination.name;
	let { atomic = true, createPath = true } = options;
	if (typeof data === "string") {
		return call<number>("files", "write", { path, text: data, atomic, createPath });
	}
	if (data instanceof Uint8Array) {
		return call<number>("files", "write", { path, data: bytesToBase64(data), atomic, createPath });
	}
	return call<number>("files", "copy", { from: data.name, path, createPath });
}

/** Creates the folder at `path`; with `recursive`, any missing parents too and an existing folder succeeds. */
export async function mkdir(
	path: string,
	options: { recursive?: boolean } = {},
): Promise<Result<void, NativeError>> {
	return call("files", "mkdir", { path, recursive: options.recursive ?? false });
}

/** The names in the folder at `path`, sorted, hidden files included. */
export async function readdir(path: string): Promise<Result<string[], NativeError>> {
	return call<string[]>("files", "readdir", { path });
}

/** How `rm` treats folders and missing paths. */
export interface RemoveOptions {
	/**
	 * Removes a folder with everything in it; a folder fails with `invalid` without it.
	 *
	 * @default false
	 */
	recursive?: boolean;
	/**
	 * Succeeds when nothing is at the path.
	 *
	 * @default false
	 */
	force?: boolean;
}

/** Deletes the file, or with `recursive` the folder, at `path`. */
export async function rm(
	path: string,
	options: RemoveOptions = {},
): Promise<Result<void, NativeError>> {
	let { recursive = false, force = false } = options;
	return call("files", "rm", { path, recursive, force });
}

/** Moves or renames `from` to `to`, replacing what is at `to`. The folder of `to` must exist. */
export async function rename(from: string, to: string): Promise<Result<void, NativeError>> {
	return call("files", "rename", { from, path: to });
}

/** Where a bookmark points now, and the data to store in place of a stale one. */
export interface ResolvedBookmark {
	path: string;
	/** The same data, or fresh data when the file moved or was renamed. */
	bookmark: Uint8Array;
	stale: boolean;
}

/**
 * Bookmark data for `path` that survives a quit and the file being moved. In the App
 * Sandbox it also keeps the access the user granted by picking the file in a panel.
 */
export async function bookmark(path: string): Promise<Result<Uint8Array, NativeError>> {
	let data = await call<string>("files", "bookmark", { path });
	if (isFailure(data)) return data;
	return success(new Uint8Array(base64ToBuffer(data.data)));
}

/**
 * Reopens data from `bookmark()`: answers the file's current path and, in the App Sandbox,
 * regains access to it for the rest of the run. Fails with `not-found` once deleted.
 */
export async function resolveBookmark(
	bookmark: Uint8Array,
): Promise<Result<ResolvedBookmark, NativeError>> {
	let resolved = await call<{ path: string; bookmark: string; stale: boolean }>(
		"files",
		"resolveBookmark",
		{ bookmark: bytesToBase64(bookmark) },
	);
	if (isFailure(resolved)) return resolved;
	return success({
		...resolved.data,
		bookmark: new Uint8Array(base64ToBuffer(resolved.data.bookmark)),
	});
}

/** The stat of `path` with its dates as `Date`s. */
async function stat(path: string): Promise<Result<FileStat, NativeError>> {
	let wire = await call<WireStat>("files", "stat", { path });
	if (isFailure(wire)) return wire;
	return success({
		...wire.data,
		created: new Date(wire.data.created),
		modified: new Date(wire.data.modified),
	});
}

/** The bytes of the file at `path`, decoded from the base64 Swift sends. */
async function readBytes(path: string): Promise<Result<Uint8Array, NativeError>> {
	let data = await call<string>("files", "read", { path });
	if (isFailure(data)) return data;
	return success(new Uint8Array(base64ToBuffer(data.data)));
}

/** The file's text parsed as JSON, a syntax error failing with `invalid`. */
async function readJSON(path: string): Promise<Result<unknown, NativeError>> {
	let text = await call<string>("files", "readText", { path });
	if (isFailure(text)) return text;
	let parsed = wrap((): unknown => JSON.parse(text.data));
	if (isFailure(parsed)) {
		return failure(new NativeError("invalid", `${path} is not JSON: ${parsed.error.message}`));
	}
	return parsed;
}
