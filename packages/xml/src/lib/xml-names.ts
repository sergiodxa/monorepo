/**
 * Implements the XML `Name` production, which both reading and writing depend on:
 * the parser uses it to find where a tag or attribute name ends, and the
 * serializer uses it to confirm a name can be written back out as valid XML.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The `:` belongs to the production itself, so a namespace-prefixed name such as
 * `content:encoded` is one name here and the prefix is resolved separately.
 */
const NAME_START =
	"A-Za-z_:\\u00C0-\\u02FF\\u0370-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD";
const NAME_REST = `${NAME_START}0-9.\\-\\u00B7\\u0300-\\u036F\\u203F-\\u2040`;

const SCANNING_PATTERN = new RegExp(`[${NAME_START}][${NAME_REST}]*`, "y");
const EXACT_PATTERN = new RegExp(`^[${NAME_START}][${NAME_REST}]*$`);

/**
 * Reads the name starting at `index`, anchored there so the parser advances
 * through the source one name at a time. An all-ASCII name is read by code; one
 * reaching past ASCII is read by the production's pattern.
 *
 * @param source - The full XML text being parsed
 * @param index - Offset the name is expected to start at
 * @returns The name, or `undefined` when no name starts there
 */
export function matchName(source: string, index: number): string | undefined {
	let code = source.charCodeAt(index);
	if (code < 128 && !isAsciiNameStart(code)) return undefined;

	let cursor = index + 1;
	if (code < 128) {
		while (cursor < source.length) {
			code = source.charCodeAt(cursor);
			if (code >= 128) break;
			if (!isNameCode(code)) return source.slice(index, cursor);
			cursor++;
		}
		if (cursor === source.length) return source.slice(index, cursor);
	}

	SCANNING_PATTERN.lastIndex = index;
	return SCANNING_PATTERN.exec(source)?.[0];
}

/**
 * Reports whether an ASCII character can continue a name, so a scanner knows a
 * name it matched in place ends there.
 *
 * @param code - A character code below 128
 * @returns Whether the character is a `NameChar`
 */
export function isNameCode(code: number): boolean {
	return isAsciiNameStart(code) || isAsciiNameRest(code);
}

/**
 * The ASCII part of `NameStartChar`: letters, `_` and `:`.
 */
function isAsciiNameStart(code: number): boolean {
	return (code >= 97 && code <= 122) || (code >= 65 && code <= 90) || code === 95 || code === 58;
}

/**
 * The ASCII characters `NameChar` adds to `NameStartChar`: digits, `.` and `-`.
 */
function isAsciiNameRest(code: number): boolean {
	return (code >= 48 && code <= 57) || code === 46 || code === 45;
}

/**
 * Reports whether a name can be written into a tag or attribute as-is, so the
 * serializer emits output that parses back into the tree it was given. An
 * all-ASCII name is checked by code; one reaching past ASCII by the pattern.
 *
 * @param value - The element or attribute name to check
 * @returns Whether the whole value is one XML name
 */
export function isValidName(value: string): boolean {
	if (typeof value !== "string") return EXACT_PATTERN.test(value);
	let code = value.charCodeAt(0);
	if (code < 128 && !isAsciiNameStart(code)) return false;

	if (code < 128) {
		let index = 1;
		while (index < value.length) {
			code = value.charCodeAt(index);
			if (code >= 128) break;
			if (!isNameCode(code)) return false;
			index++;
		}
		if (index === value.length) return true;
	}

	return EXACT_PATTERN.test(value);
}
