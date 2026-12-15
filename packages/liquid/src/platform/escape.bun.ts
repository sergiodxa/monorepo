/**
 * The `#platform/escape` variant Bun resolves: `Bun.escapeHTML` replaces the same five
 * characters natively, writing `&#x27;` for `'`, which this variant rewrites to the `&#39;`
 * every other variant writes. A text it leaves the same length had nothing to replace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EscapePlatform } from "./types.js";

/** Escapes natively, keeping a clean text the same string and `'` as `&#39;`. */
function escapeHTML(text: string): string {
	let escaped = Bun.escapeHTML(text);
	if (escaped.length === text.length) return text;
	return escaped.includes("&#x27;") ? escaped.replaceAll("&#x27;", "&#39;") : escaped;
}

/** Escapes with Bun's native escaper. */
export default { variant: "bun", escapeHTML } satisfies EscapePlatform;
