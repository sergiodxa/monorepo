/**
 * Tests for reading a part of a list from a source that also answers spoilers, wherever they fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { failure, isFailure, success, unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import type { List, PageSummary } from "../types.js";

import { WikiSourceError } from "../errors.js";

import type { ReadList } from "./read-part.js";

import { readPart } from "./read-part.js";

/** Lists a page per character, named by its place; `x` is a spoiler. */
function listOf(pages: string): ReadList<PageSummary> {
	let items = Array.from(pages, (mark, index) => ({
		slug: String(index),
		title: mark,
		language: "en",
		spoiler: mark === "x",
	}));
	return async ({ cursor, limit }) => {
		let start = cursor === undefined ? 0 : Number(cursor);
		let end = start + limit;
		return success({
			items: items.slice(start, end),
			cursor: end < items.length ? String(end) : null,
		});
	};
}

/** Every part of the list, each as the names it shows. */
async function parts(pages: string, limit: number): Promise<string[]> {
	let found: string[] = [];
	let cursor: string | null = null;
	do {
		let part: List<PageSummary> = unwrap(await readPart(listOf(pages), limit, cursor));
		found.push(part.items.map((item) => item.title).join(""));
		cursor = part.cursor;
	} while (cursor !== null);
	return found;
}

test.each([
	["abcd", ["ab", "cd"]],
	["axbxc", ["ab", "c"]],
	["xxxxab", ["ab"]],
	["abxxxxxc", ["ab", "c"]],
	["abxxxxx", ["ab"]],
	["xxx", [""]],
	["", [""]],
])("fills the parts of %j and ends with something to show", async (pages, expected) => {
	expect(await parts(pages, 2)).toEqual(expected);
});

test("returns the failure of the source", async () => {
	let result = await readPart(async () => failure(new WikiSourceError("offline")), 2, null);

	expect(isFailure(result) && result.error.message).toBe("offline");
});
