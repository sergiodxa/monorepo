/**
 * The portable `#platform/escape` variant, which Node, workerd and browsers resolve: a regular
 * expression finds the first character to replace, which is faster than a character loop over
 * the clean prefix on both engines, and a loop writes the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EscapePlatform } from "./types.js";

/** The entity `escape` writes for a character code, or `undefined` for one it keeps. */
function entityOf(code: number): string | undefined {
	switch (code) {
		case 34:
			return "&quot;";
		case 38:
			return "&amp;";
		case 39:
			return "&#39;";
		case 60:
			return "&lt;";
		case 62:
			return "&gt;";
		default:
			return undefined;
	}
}

/** Escapes from the first character a regular expression finds, returning clean text as is. */
function escapeHTML(text: string): string {
	let index = text.search(/[&<>"']/);
	if (index === -1) return text;
	let out = "";
	let last = 0;
	for (; index < text.length; index++) {
		let entity = entityOf(text.charCodeAt(index));
		if (entity === undefined) continue;
		out += text.slice(last, index) + entity;
		last = index + 1;
	}
	return out + text.slice(last);
}

/** Escapes with a scan in JavaScript. */
export default { variant: "web", escapeHTML } satisfies EscapePlatform;
