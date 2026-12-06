/**
 * Files anywhere the user can reach, read and written off the main thread. Paths may
 * start with `~`, binary content crosses as base64, and failures are `not-found`,
 * `denied` or `failed`, so a missing file is a branch rather than an exception.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** How a write lands on disk. */
export interface WriteOptions {
	/**
	 * Writes to a temporary file and moves it into place, so a reader never sees half a file.
	 *
	 * @default true
	 */
	atomic?: boolean;
}

/** What `stat` reports about a file or folder. */
export interface FileStat {
	/** In bytes. */
	size: number;
	/** ISO 8601. */
	modified: string;
	directory: boolean;
}

/** The UTF-8 text of the file at `path`. */
export async function readText(path: string): Promise<Result<string, NativeError>> {
	return call<string>("files", "readText", { path });
}

/** Writes `text` as UTF-8 to `path`, replacing the file. The folder must exist. */
export async function writeText(
	path: string,
	text: string,
	options: WriteOptions = {},
): Promise<Result<void, NativeError>> {
	return call("files", "writeText", { path, text, ...options });
}

/** The bytes of the file at `path`, as base64. */
export async function read(path: string): Promise<Result<string, NativeError>> {
	return call<string>("files", "read", { path });
}

/** Writes base64 `data` to `path`, replacing the file. Fails with `invalid` for bad base64. */
export async function write(
	path: string,
	data: string,
	options: WriteOptions = {},
): Promise<Result<void, NativeError>> {
	return call("files", "write", { path, data, ...options });
}

/** Whether a file or folder exists at `path`. */
export async function exists(path: string): Promise<Result<boolean, NativeError>> {
	return call<boolean>("files", "exists", { path });
}

/** The size, modification time and kind of what is at `path`. */
export async function stat(path: string): Promise<Result<FileStat, NativeError>> {
	return call<FileStat>("files", "stat", { path });
}

/** The names in the folder at `path`, sorted, hidden files included. */
export async function list(path: string): Promise<Result<string[], NativeError>> {
	return call<string[]>("files", "list", { path });
}

/** Deletes the file, or the folder with everything in it, at `path`. */
export async function remove(path: string): Promise<Result<void, NativeError>> {
	return call("files", "remove", { path });
}

/** Creates the folder at `path`, and with `recursive` (the default) any missing parents. */
export async function makeDirectory(
	path: string,
	recursive = true,
): Promise<Result<void, NativeError>> {
	return call("files", "makeDirectory", { path, recursive });
}

/** Where a bookmark points now, and the data to store in place of a stale one. */
export interface ResolvedBookmark {
	path: string;
	/** The same data, or fresh data when the file moved or was renamed. */
	bookmark: string;
	stale: boolean;
}

/**
 * A base64 bookmark for `path` that survives a quit and the file being moved. In the App
 * Sandbox it also keeps the access the user granted by picking the file in a panel.
 */
export async function bookmark(path: string): Promise<Result<string, NativeError>> {
	return call<string>("files", "bookmark", { path });
}

/**
 * Reopens a bookmark from `bookmark()`: answers the file's current path and, in the App
 * Sandbox, regains access to it for the rest of the run. Fails with `not-found` once deleted.
 */
export async function resolveBookmark(
	bookmark: string,
): Promise<Result<ResolvedBookmark, NativeError>> {
	return call<ResolvedBookmark>("files", "resolveBookmark", { bookmark });
}
