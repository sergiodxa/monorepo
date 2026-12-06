/**
 * The app's records in Spotlight: `index()` adds or replaces items a system search finds,
 * and opening a result emits `continue` with the item's id after the active window opened
 * its path. Items stay indexed across launches until `remove()` or `removeAll()`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** One record as Spotlight lists it. */
export interface SpotlightItem {
	/** Stable per record; indexing the same id again replaces the item. */
	id: string;
	title: string;
	/** The line under the title in results. */
	description?: string;
	keywords?: string[];
	/** The app path opening the result shows, starting with `/`. */
	path: string;
	/** A group `removeAll(domain)` clears at once, such as `"notes"`. */
	domain?: string;
}

/**
 * Adds `items` to Spotlight, replacing those already indexed under the same ids. Fails
 * with `invalid` when any item lacks an id, a title or a `/` path (then none is indexed),
 * `unsupported` where Spotlight indexing is off, and `failed` when the index refuses.
 *
 * @example await spotlight.index(notes.map((note) => ({ id: String(note.id), title: note.title, path: `/notes/${note.id}`, domain: "notes" })));
 */
export async function index(items: SpotlightItem[]): Promise<Result<void, NativeError>> {
	return call("spotlight", "index", { items });
}

/** Removes the items with `ids` from Spotlight; an id never indexed is ignored. */
export async function remove(ids: string[]): Promise<Result<void, NativeError>> {
	return call("spotlight", "remove", { ids });
}

/** Removes every item in `domain`, or every item the app indexed when it is left out. */
export async function removeAll(domain?: string): Promise<Result<void, NativeError>> {
	return call("spotlight", "removeAll", domain === undefined ? {} : { domain });
}
