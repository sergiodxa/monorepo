/**
 * The `#platform/escape` variant Bun resolves: `Bun.escapeHTML` replaces `&`, `<` and `>`
 * natively, and also quotes, which this variant writes back as the quotes every other variant
 * keeps. A text it leaves the same length had nothing to replace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EscapePlatform } from "./types.js";

/** Escapes natively, then restores the quotes `Bun.escapeHTML` replaced. */
function escapeMarkup(text: string): string {
	let escaped = Bun.escapeHTML(text);
	if (escaped.length === text.length) return text;
	if (escaped.includes("&quot;")) escaped = escaped.replaceAll("&quot;", '"');
	return escaped.includes("&#x27;") ? escaped.replaceAll("&#x27;", "'") : escaped;
}

/** Escapes with Bun's native escaper. */
export default { variant: "bun", escapeMarkup } satisfies EscapePlatform;
