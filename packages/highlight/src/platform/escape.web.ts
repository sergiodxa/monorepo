/**
 * The portable `#platform/escape` variant, which Node, workerd and browsers resolve: three
 * native replacements, which `highlight` calls only on a token that holds a character to
 * replace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EscapePlatform } from "./types.js";

/** Replaces each of the three characters in turn, `&` first so no entity is escaped twice. */
function escapeMarkup(text: string): string {
	return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Escapes with string replacements. */
export default { variant: "web", escapeMarkup } satisfies EscapePlatform;
