/**
 * Where cities are kept between visits: two slots, the autosave and the player's own save, in
 * IndexedDB, whose quota grows with the disk, so a large city fits. Saves from before live in
 * localStorage; `moveLegacySaves` copies each across and removes the old one only once read back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { SaveFile } from "~/app/services/engines/catalog";

import { readSaveFile } from "~/app/services/engines/catalog";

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

/** The saved cities: a read returns null for an empty slot or one that no longer parses. */
export interface SaveStore {
	read(slot: Slot): Promise<SaveFile | null>;
	write(slot: Slot, file: SaveFile): Promise<Result<null, Error>>;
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
 * windows do). Writes to one slot commit in the order they were made.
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
	return success({
		async read(slot) {
			try {
				let transaction = database.transaction(SAVES_STORE, "readonly");
				let value = await settled(transaction.objectStore(SAVES_STORE).get(slot));
				return readSaveFile(value);
			} catch {
				return null;
			}
		},
		async write(slot, file) {
			try {
				let transaction = database.transaction(SAVES_STORE, "readwrite");
				transaction.objectStore(SAVES_STORE).put(file, slot);
				await committed(transaction);
				return success(null);
			} catch (error) {
				return failure(asError(error));
			}
		},
	});
}

/**
 * The slots kept in localStorage as JSON, for a browser that refuses IndexedDB, so the game
 * still saves there, within its smaller quota.
 */
export function localSaveStore(
	storage: LegacyStorage & { setItem(key: string, value: string): void },
): SaveStore {
	return {
		async read(slot) {
			let text = storage.getItem(LEGACY_KEYS[slot]);
			if (text === null) return null;
			try {
				return readSaveFile(JSON.parse(text));
			} catch {
				return null;
			}
		},
		async write(slot, file) {
			try {
				storage.setItem(LEGACY_KEYS[slot], JSON.stringify(file));
				return success(null);
			} catch (error) {
				return failure(asError(error));
			}
		},
	};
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
	if (current !== null && current.state.time >= file.state.time) {
		storage.removeItem(LEGACY_KEYS[slot]);
		return "kept-newer";
	}
	let written = await store.write(slot, file);
	if (written.status === "failure") return "failed";
	let copy = await store.read(slot);
	if (copy === null || JSON.stringify(copy) !== JSON.stringify(file)) return "failed";
	storage.removeItem(LEGACY_KEYS[slot]);
	return "moved";
}
