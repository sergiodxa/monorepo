/**
 * A key-value storage kept in one JSON file, for the Bun runtime, which has no
 * `localStorage`. Reads come from memory and every write replaces the file atomically,
 * so a crash leaves either the old values or the new ones on disk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeyValueStorage } from "./storage.js";

/** The environment variable naming the app's Application Support folder in the Bun runtime. */
export const DATA_DIRECTORY_ENV = "DESKTOP_DATA_DIR";

/** The part of `node:fs` the storage uses, loaded when it runs so WebKit bundles stay free of it. */
interface FileSystem {
	readFileSync(path: string, encoding: "utf8"): string;
	writeFileSync(path: string, data: string, options: { mode: number }): void;
	renameSync(from: string, to: string): void;
	mkdirSync(path: string, options: { recursive: true; mode: number }): unknown;
}

/**
 * The storage in `file`, by default `storage.json` in the app's Application Support folder.
 * A missing or unreadable file starts empty; with no file and no folder (outside the app)
 * the values last as long as the object. The file is readable by this user alone.
 *
 * @example let storage = globalThis.localStorage ?? createFileStorage();
 */
export function createFileStorage(file = defaultFile()): KeyValueStorage {
	let fs = fileSystem();
	let entries = new Map<string, string>();
	if (fs !== null && file !== null) {
		for (let [key, value] of Object.entries(read(fs, file))) entries.set(key, value);
	}

	/** Writes every entry to a sibling file, then moves it over `file`. */
	function persist() {
		if (fs === null || file === null) return;
		let folder = file.slice(0, Math.max(file.lastIndexOf("/"), 0));
		if (folder !== "") fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
		let staged = `${file}.${process.pid}.tmp`;
		fs.writeFileSync(staged, JSON.stringify(Object.fromEntries(entries)), { mode: 0o600 });
		fs.renameSync(staged, file);
	}

	return {
		getItem(key) {
			return entries.get(key) ?? null;
		},
		setItem(key, value) {
			entries.set(key, String(value));
			persist();
		},
		removeItem(key) {
			if (entries.delete(key)) persist();
		},
	};
}

/** `storage.json` in the folder the host named, or `null` outside the app. */
function defaultFile(): string | null {
	let folder = typeof process === "object" ? process.env[DATA_DIRECTORY_ENV] : undefined;
	return folder === undefined || folder === "" ? null : `${folder}/storage.json`;
}

/** `node:fs` from the running runtime, or `null` where there is none. */
function fileSystem(): FileSystem | null {
	if (typeof process !== "object") return null;
	let load: unknown = Reflect.get(process, "getBuiltinModule");
	if (typeof load !== "function") return null;
	let fs: unknown = Reflect.apply(load, process, ["node:fs"]);
	return typeof fs === "object" && fs !== null ? (fs as FileSystem) : null;
}

/** The string entries stored in `file`; anything else in it is left out. */
function read(fs: FileSystem, file: string): Record<string, string> {
	let parsed: unknown;
	try {
		parsed = JSON.parse(fs.readFileSync(file, "utf8"));
	} catch {
		return {};
	}
	if (typeof parsed !== "object" || parsed === null) return {};
	let entries: Record<string, string> = {};
	for (let [key, value] of Object.entries(parsed)) {
		if (typeof value === "string") entries[key] = value;
	}
	return entries;
}
