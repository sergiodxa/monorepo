/**
 * Reads a part of a list with spoilers left out. A source answers them, marked, for those who may name
 * them, so a part is filled from as many answers as it takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { WikiSourceError } from "../errors.js";
import type { List, PageSummary, SourceResult } from "../types.js";

/** Asks the source for entries after a cursor. */
export type ReadList<Item> = (options: {
	cursor?: string;
	limit: number;
}) => SourceResult<List<Item>>;

/**
 * A part holds entries up to its limit and only offers to continue when there is something to show, so
 * no reader follows a link to an empty list or learns from one that something is hidden.
 *
 * @param read - The question to the source
 * @param limit - How many entries the part holds
 * @param cursor - Where the part starts; `null` for the start of the list
 */
export async function readPart<Item extends PageSummary>(
	read: ReadList<Item>,
	limit: number,
	cursor: string | null,
): Promise<Result<List<Item>, WikiSourceError>> {
	let items: Item[] = [];
	let after = cursor;
	do {
		let part = await read(from(after, limit - items.length));
		if (isFailure(part)) return part;
		items.push(...part.data.items.filter((item) => !item.spoiler));
		after = part.data.cursor;
	} while (after !== null && items.length < limit);

	let ahead = after;
	while (ahead !== null) {
		let rest = await read(from(ahead, limit));
		if (isFailure(rest)) return rest;
		if (rest.data.items.some((item) => !item.spoiler)) return success({ items, cursor: after });
		ahead = rest.data.cursor;
	}
	return success({ items, cursor: null });
}

/** Leaves the cursor out at the start of a list, as a source expects. */
function from(cursor: string | null, limit: number): { cursor?: string; limit: number } {
	return cursor === null ? { limit } : { cursor, limit };
}
