/**
 * Escapes the characters that carry meaning as markup when XML text and
 * attribute values are serialized, so the output re-parses into the tree it came
 * from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

const TEXT_PATTERN = /[<>&]/;
const ATTRIBUTE_PATTERN = /[<>&"\t\n\r]/;

/**
 * Escapes a text node. `>` is escaped alongside `<` and `&` so that a literal
 * `]]>` in the content reaches the reader as text.
 *
 * @param value - The text node content
 * @returns The escaped text
 */
export function escapeText(value: string): string {
	let first = value.search(TEXT_PATTERN);
	if (first === -1) return value;
	return escapeFrom(value, first, false);
}

/**
 * Escapes an attribute value. Tabs and line breaks become numeric references so
 * they survive the round trip intact, since a parser reads the literal
 * characters as spaces.
 *
 * @param value - The attribute value
 * @returns The escaped value, safe to place between double quotes
 */
export function escapeAttribute(value: string): string {
	let first = value.search(ATTRIBUTE_PATTERN);
	if (first === -1) return value;
	return escapeFrom(value, first, true);
}

/**
 * Copies `value` from its first character needing a reference, replacing each
 * such character in one pass. Attribute values also escape `"`, tab, line feed
 * and carriage return, which text leaves as they are.
 */
function escapeFrom(value: string, first: number, attribute: boolean): string {
	let out = value.slice(0, first);
	let cursor = first;

	for (let index = first; index < value.length; index++) {
		let replacement = referenceFor(value.charCodeAt(index), attribute);
		if (replacement === undefined) continue;
		out += value.slice(cursor, index) + replacement;
		cursor = index + 1;
	}

	return out + value.slice(cursor);
}

/**
 * The reference that stands for one character, or `undefined` when it is written
 * as itself.
 */
function referenceFor(code: number, attribute: boolean): string | undefined {
	if (code === 60) return "&lt;";
	if (code === 62) return "&gt;";
	if (code === 38) return "&amp;";
	if (!attribute) return undefined;
	if (code === 34) return "&quot;";
	if (code === 9) return "&#9;";
	if (code === 10) return "&#10;";
	if (code === 13) return "&#13;";
	return undefined;
}
