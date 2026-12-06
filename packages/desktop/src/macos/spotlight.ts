/**
 * The app's records in Spotlight, one index per domain: `createIndex({ domain })` answers
 * an index whose `set`, `delete`, `replace` and `clear` act on that domain alone. Opening a
 * result emits `continue` with the item's id after the active window opened its path.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";
import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";

import { bytesToBase64 } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** One record as Spotlight lists it. */
export interface SpotlightItem {
	/** Unique across every domain of the app; setting the same id again replaces the item. */
	id: string;
	title: string;
	/** The line under the title in results. */
	description?: string;
	keywords?: string[];
	/** The app path opening the result shows: one leading `/`, on this app's origin. */
	path: string;
	/** A PNG or JPEG shown beside the result. */
	thumbnail?: Uint8Array;
	/** When the record last changed; Spotlight ranks recently changed items higher. */
	modifiedAt?: Date;
}

/** How a domain's index behaves. */
export interface SpotlightIndexOptions {
	/** The group this index owns, such as `"notes"`; each index acts on its own domain only. */
	domain: string;
	/**
	 * How long each item stays findable after it is set; Spotlight drops it then.
	 * Items stay until deleted when this is left out.
	 */
	expiresIn?: DurationInput;
}

/** One domain's records in Spotlight. Every call fails with `unsupported` where indexing is off. */
export interface SpotlightIndex {
	readonly domain: string;
	/**
	 * Adds `items`, replacing those already indexed under the same ids. Fails with `invalid`
	 * when any item lacks an id, a title or a path on the app's origin (then none is set).
	 */
	set(items: SpotlightItem[]): Promise<Result<void, NativeError>>;
	/** Removes the items with `ids`; an id never set is ignored. */
	delete(ids: string[]): Promise<Result<void, NativeError>>;
	/**
	 * Makes `items` the domain's whole content in one batch, so a search finds either the old
	 * set or the new one. Every item is checked first, and an `invalid` one leaves the domain as it was.
	 */
	replace(items: SpotlightItem[]): Promise<Result<void, NativeError>>;
	/** Removes every item in the domain. */
	clear(): Promise<Result<void, NativeError>>;
}

/**
 * Answers the index for `domain`. Creating one is free; the calls reach Spotlight.
 *
 * @example let search = spotlight.createIndex({ domain: "notes", expiresIn: "90 days" });
 * @example await search.replace(notes.map((note) => ({ id: `note-${note.id}`, title: note.title, path: `/notes/${note.id}` })));
 */
export function createIndex(options: SpotlightIndexOptions): SpotlightIndex {
	let { domain } = options;
	let expiresIn = options.expiresIn === undefined ? undefined : toMs(options.expiresIn);
	return {
		domain,
		set: (items) => call("spotlight", "set", { domain, items: items.map(encode), expiresIn }),
		delete: (ids) => call("spotlight", "delete", { domain, ids }),
		replace: (items) =>
			call("spotlight", "replace", { domain, items: items.map(encode), expiresIn }),
		clear: () => call("spotlight", "clear", { domain }),
	};
}

/** Removes every item the app indexed, in every domain. */
export async function clear(): Promise<Result<void, NativeError>> {
	return call("spotlight", "clear", {});
}

/** The item as the bridge carries it: the thumbnail as base64 and the date as ISO 8601. */
function encode(item: SpotlightItem): Record<string, unknown> {
	let { thumbnail, modifiedAt, ...rest } = item;
	return {
		...rest,
		...(thumbnail === undefined ? {} : { thumbnail: bytesToBase64(thumbnail) }),
		...(modifiedAt === undefined ? {} : { modifiedAt: modifiedAt.toISOString() }),
	};
}
