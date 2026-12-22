/**
 * Where cities are kept between visits: two slots, the autosave and the player's own save, in
 * IndexedDB, as the engine's compressed binary save where it writes one, so a large city fits and
 * saves without a copy of its state on the page. Saves from before move from localStorage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { SaveFile } from "~/app/services/engines/catalog";
import type { SavedWorldState } from "~/app/services/simulation/types";

import { readSaveFile } from "~/app/services/engines/catalog";
import { readSaveHeader } from "~/app/services/engines/save-bytes";

/** The two places a city is saved. */
export type Slot = "autosave" | "save";

/** The localStorage key each slot used before saves moved to IndexedDB. */
export const LEGACY_KEYS: Readonly<Record<Slot, string>> = {
	autosave: "civitas:autosave",
	save: "civitas:save",
};

/** The database holding the slots, and its one object store keyed by slot. */
export const SAVES_DATABASE = "civitas";

/** The object store inside `SAVES_DATABASE`. */
const SAVES_STORE = "saves";

/** The part of `Storage` the move from localStorage uses. */
export interface LegacyStorage {
	getItem(key: string): string | null;
	removeItem(key: string): void;
}

/**
 * A saved city: the engine that wrote it, the game minute it was saved at, and what an `init`
 * message takes to restore it, the engine's binary save or, from an engine without one, its state.
 */
export interface Saved {
	engine: string;
	time: number;
	restore: { saveBytes: Uint8Array } | { save: SavedWorldState };
}

/** A JSON save file as a saved city. */
export function savedFromFile(file: SaveFile): Saved {
	return { engine: file.engine, time: file.state.time, restore: { save: file.state } };
}

/**
 * A binary save the engine wrote at game minute `time` as a saved city, or null when its header
 * does not read, so a corrupt answer is never stored over a good save.
 */
export function savedFromBytes(bytes: Uint8Array, time: number): Saved | null {
	let header = readSaveHeader(bytes);
	if (header === null) return null;
	return { engine: header.engine, time, restore: { saveBytes: bytes } };
}

/** A binary save as the store keeps it; a JSON save file is kept as it is, format 1. */
interface BinaryRecord {
	format: 2;
	engine: string;
	time: number;
	bytes: Uint8Array;
}

/** What the store writes for `saved`. */
function recordOf(saved: Saved): BinaryRecord | SaveFile {
	if ("saveBytes" in saved.restore) {
		return { format: 2, engine: saved.engine, time: saved.time, bytes: saved.restore.saveBytes };
	}
	return { format: 1, engine: saved.engine, state: saved.restore.save };
}

/** A stored record as a saved city, or null when it is neither kind of record. */
function savedOf(value: unknown): Saved | null {
	if (typeof value === "object" && value !== null && (value as { format?: unknown }).format === 2) {
		let { engine, time, bytes } = value as Partial<BinaryRecord>;
		if (typeof engine !== "string" || typeof time !== "number") return null;
		if (!(bytes instanceof Uint8Array) || readSaveHeader(bytes) === null) return null;
		return { engine, time, restore: { saveBytes: bytes } };
	}
	let file = readSaveFile(value);
	return file === null ? null : savedFromFile(file);
}

/** The saved cities: a read returns null for an empty slot or one that no longer parses. */
export interface SaveStore {
	read(slot: Slot): Promise<Saved | null>;
	/** Replaces the slot; on any failure, a full quota included, the slot keeps what it held. */
	write(slot: Slot, saved: Saved): Promise<Result<null, Error>>;
}

/** `error` as an `Error`. */
function asError(error: unknown): Error {
	return error instanceof Error ? error : new Error(String(error));
}

/** A request's result once it succeeds. */
function settled<T>(request: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		request.addEventListener("success", () => resolve(request.result));
		request.addEventListener("error", () => reject(request.error));
	});
}

/** Resolves once a transaction commits, and rejects when it aborts, such as on a full quota. */
function committed(transaction: IDBTransaction): Promise<void> {
	return new Promise((resolve, reject) => {
		transaction.addEventListener("complete", () => resolve());
		transaction.addEventListener("abort", () => reject(transaction.error));
		transaction.addEventListener("error", () => reject(transaction.error));
	});
}

/**
 * The slots in IndexedDB, or an error when the browser refuses the database (some private
 * windows do). Writes to one slot commit in the order they were made, and the connection closes
 * when another page upgrades or deletes the database, so that page never waits on this one.
 */
export async function openSaveStore(
	name: string = SAVES_DATABASE,
): Promise<Result<SaveStore, Error>> {
	let database: IDBDatabase;
	try {
		let request = indexedDB.open(name, 1);
		request.addEventListener("upgradeneeded", () => {
			request.result.createObjectStore(SAVES_STORE);
		});
		database = await settled(request);
	} catch (error) {
		return failure(asError(error));
	}
	database.addEventListener("versionchange", () => database.close());
	return success({
		async read(slot) {
			try {
				let transaction = database.transaction(SAVES_STORE, "readonly");
				let value = await settled(transaction.objectStore(SAVES_STORE).get(slot));
				return savedOf(value);
			} catch {
				return null;
			}
		},
		async write(slot, saved) {
			try {
				let transaction = database.transaction(SAVES_STORE, "readwrite");
				transaction.objectStore(SAVES_STORE).put(recordOf(saved), slot);
				await committed(transaction);
				return success(null);
			} catch (error) {
				return failure(asError(error));
			}
		},
	});
}

/**
 * The slots kept in localStorage as JSON, a binary save as base64 text, for a browser that
 * refuses IndexedDB, so the game still saves there, within its smaller quota.
 */
export function localSaveStore(
	storage: LegacyStorage & { setItem(key: string, value: string): void },
): SaveStore {
	return {
		async read(slot) {
			let text = storage.getItem(LEGACY_KEYS[slot]);
			if (text === null) return null;
			try {
				let value: unknown = JSON.parse(text);
				let bytes = (value as { bytes?: unknown } | null)?.bytes;
				if (typeof bytes === "string") value = { ...(value as object), bytes: fromBase64(bytes) };
				return savedOf(value);
			} catch {
				return null;
			}
		},
		async write(slot, saved) {
			try {
				let record = recordOf(saved);
				let text = JSON.stringify(
					record.format === 2 ? { ...record, bytes: toBase64(record.bytes) } : record,
				);
				storage.setItem(LEGACY_KEYS[slot], text);
				return success(null);
			} catch (error) {
				return failure(asError(error));
			}
		},
	};
}

/** `bytes` as base64 text. */
function toBase64(bytes: Uint8Array): string {
	let text = "";
	for (let start = 0; start < bytes.length; start += 0x8000) {
		text += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
	}
	return btoa(text);
}

/** Base64 `text` as bytes. */
function fromBase64(text: string): Uint8Array {
	return Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
}

/** What happened to one slot's old copy in localStorage. */
export type Moved = "moved" | "kept-newer" | "unreadable" | "failed";

/**
 * Moves each slot's save from localStorage into `store`. The old save is written, read back and
 * compared, and only an identical copy lets the old one go; on any failure the old one stays. A
 * slot whose store copy is as far along in game time keeps that copy, and the old one goes.
 */
export async function moveLegacySaves(
	store: SaveStore,
	storage: LegacyStorage,
): Promise<Partial<Record<Slot, Moved>>> {
	let report: Partial<Record<Slot, Moved>> = {};
	for (let slot of ["autosave", "save"] as const) {
		let text = storage.getItem(LEGACY_KEYS[slot]);
		if (text === null) continue;
		report[slot] = await moveOne(store, storage, slot, text);
	}
	return report;
}

/** Moves one slot's old copy, `text`, and says what became of it. */
async function moveOne(
	store: SaveStore,
	storage: LegacyStorage,
	slot: Slot,
	text: string,
): Promise<Moved> {
	let file: SaveFile | null;
	try {
		file = readSaveFile(JSON.parse(text));
	} catch {
		file = null;
	}
	if (file === null) return "unreadable";
	let current = await store.read(slot);
	if (current !== null && current.time >= file.state.time) {
		storage.removeItem(LEGACY_KEYS[slot]);
		return "kept-newer";
	}
	let saved = savedFromFile(file);
	let written = await store.write(slot, saved);
	if (written.status === "failure") return "failed";
	let copy = await store.read(slot);
	if (copy === null || JSON.stringify(copy) !== JSON.stringify(saved)) return "failed";
	storage.removeItem(LEGACY_KEYS[slot]);
	return "moved";
}
