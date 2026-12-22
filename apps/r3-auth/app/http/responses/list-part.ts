/**
 * The addresses of a list read in parts: each part has a page of its own for a browser without
 * script, and an address that answers with its rows alone for the list to go on with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The parameter of an address that answers with rows alone. */
const PART_PARAM = "frame";

/** What comes after some rows: its page, and where only its rows come from. */
export interface NextPart {
	href: string;
	src: string;
}

/** The address of a page with one parameter changed, or removed for `null`. */
export function changeParam(url: URL, name: string, value: string | null): URL {
	let next = new URL(url);
	if (value === null) next.searchParams.delete(name);
	else next.searchParams.set(name, value);
	return next;
}

/** An address of this server as a link writes it. */
export function toHref(url: URL): string {
	return `${url.pathname}${url.search}`;
}

/** Whether only the rows are asked for. */
export function isPart(url: URL): boolean {
	return url.searchParams.has(PART_PARAM);
}

/** The address of the page a request is about, whether or not it asks for only the rows. */
export function pageUrl(url: URL): URL {
	return changeParam(url, PART_PARAM, null);
}

/**
 * The part that starts where these rows end.
 *
 * @param param - The parameter saying where a part starts.
 * @param cursor - Where the next one does, or `null` after the last.
 */
export function nextPart(url: URL, param: string, cursor: string | null): NextPart | null {
	if (cursor === null) return null;
	let next = changeParam(url, param, cursor);
	return { href: toHref(next), src: toHref(changeParam(next, PART_PARAM, "1")) };
}
