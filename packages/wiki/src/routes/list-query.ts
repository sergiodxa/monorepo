/**
 * The query of an address that lists pages. Only the parameters a list understands are read, and in one
 * form, so any other leaves the answer and its validator as they are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How many characters of a search are looked for; the rest of a longer one is ignored. */
const SEARCH_LENGTH = 200;

/** Where a list is, and what it looks for. */
export interface ListQuery {
	/** The words to look for; empty on a list that is not a search. */
	words: string;
	/** Where the list continues; `null` at its start. */
	cursor: string | null;
}

/**
 * @param params - The request's query
 * @param searching - Whether the address reads words to look for, and is empty without them
 * @returns The query, its words with single spaces between them
 */
export function readListQuery(params: URLSearchParams, searching: boolean): ListQuery {
	let cursor = params.get("cursor") || null;
	if (!searching) return { words: "", cursor };

	let written = (params.get("q") ?? "").trim().replace(/\s+/gu, " ");
	let words = Array.from(written).slice(0, SEARCH_LENGTH).join("").trim();
	return { words, cursor: words === "" ? null : cursor };
}

/**
 * @param path - The address of a list
 * @param query - Where in the list to lead
 * @returns The address with the parameters that are not empty
 * @example listAddress("/wiki/-/search", { words: "bat", cursor: null }) // "/wiki/-/search?q=bat"
 */
export function listAddress(path: string, { words, cursor }: ListQuery): string {
	let params = new URLSearchParams();
	if (words !== "") params.set("q", words);
	if (cursor !== null) params.set("cursor", cursor);
	return params.size === 0 ? path : `${path}?${params}`;
}
