/**
 * Decides which URLs of a page reach a browser. Pages may be written by anyone, so a link or image
 * keeps its URL only when it stays on the site or names a scheme that opens a page or a message.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The schemes a page may name. */
const SAFE_SCHEMES = new Set(["http", "https", "mailto"]);

/** A leading `scheme:`, once the characters a browser drops while reading a URL are gone. */
const SCHEME = /^([a-z][a-z\d+.-]*):/i;

/**
 * @param url - A URL as a page wrote it
 * @returns The URL, or `undefined` when it names any scheme but `http`, `https` and `mailto`
 * @example safeURL("java\tscript:alert(1)") // undefined
 */
export function safeURL(url: string): string | undefined {
	let visible = Array.from(url, (character) =>
		character.charCodeAt(0) > 0x20 ? character : "",
	).join("");
	let scheme = SCHEME.exec(visible)?.[1];
	if (scheme === undefined || SAFE_SCHEMES.has(scheme.toLowerCase())) return url;
	return undefined;
}
