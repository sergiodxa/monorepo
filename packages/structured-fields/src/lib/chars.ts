/**
 * Character classes of the RFC 9651 grammar as one lookup table of bit flags, shared by
 * the parser and the serializer so both read a key, a Token or a digit by the same rule
 * with one indexed load per character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A digit, `0`–`9`. */
export const DIGIT = 1;

/** A character a Token may continue with: `tchar`, `:` and `/`. */
export const TOKEN_CHAR = 2;

/** A character a key may continue with: lowercase letters, digits, `_`, `-`, `.`, `*`. */
export const KEY_CHAR = 4;

/** A character a key may start with: a lowercase letter or `*`. */
export const KEY_START = 8;

/** A character a Token may start with: a letter or `*`. */
export const TOKEN_START = 16;

/**
 * Each ASCII character's classes. A code past the table, and `charCodeAt` past the end of
 * a string (`NaN`), read `undefined`, which matches no flag.
 */
export const CHAR_CLASS: Uint8Array = buildCharClasses();

/**
 * @returns The table behind `CHAR_CLASS`
 */
function buildCharClasses(): Uint8Array {
	let table = new Uint8Array(128);
	let mark = (chars: string, flag: number) => {
		for (let index = 0; index < chars.length; index++) table[chars.charCodeAt(index)]! |= flag;
	};
	let digits = "0123456789";
	let lower = "abcdefghijklmnopqrstuvwxyz";
	let upper = lower.toUpperCase();
	mark(digits, DIGIT);
	mark(`!#$%&'*+-.^_\`|~:/${digits}${lower}${upper}`, TOKEN_CHAR);
	mark(`${lower}${digits}_-.*`, KEY_CHAR);
	mark(`${lower}*`, KEY_START);
	mark(`${lower}${upper}*`, TOKEN_START);
	return table;
}

/**
 * @param text - Anything
 * @param start - Flag the first character must carry
 * @param rest - Flag every later character must carry
 * @returns Whether the text is non-empty and every character carries its flag
 */
export function matchesClasses(text: string, start: number, rest: number): boolean {
	let length = text.length;
	if (length === 0 || !(CHAR_CLASS[text.charCodeAt(0)]! & start)) return false;
	for (let index = 1; index < length; index++) {
		if (!(CHAR_CLASS[text.charCodeAt(index)]! & rest)) return false;
	}
	return true;
}
