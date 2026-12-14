/**
 * The RFC 9651 section 4.2 parsing algorithms, step by step: the three top-level types,
 * inner lists, parameters, keys and the eight bare item types. Any failure fails the whole
 * field, so each step either returns its value or the `FAILED` marker with the reason set.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { SF } from "./types.js";

import { decodeBase64 } from "./base64.js";
import { CHAR_CLASS, DIGIT, KEY_CHAR, KEY_START, TOKEN_CHAR, TOKEN_START } from "./chars.js";
import { StructuredFieldParseError } from "./errors.js";
import { Decimal, DisplayString, Token } from "./values.js";

/** Returned by a step that failed; the reason sits on the cursor. */
const FAILED: unique symbol = Symbol("failed");

/** A step's outcome. */
type Step<T> = T | typeof FAILED;

/** Anything outside visible ASCII and space, which a field value may not carry. */
const NON_ASCII = /[^\x20-\x7e\t]/;

/** Characters a Byte Sequence's base64 content may use. */
const BASE64_CONTENT = /^[A-Za-z0-9+/=]*$/;

/** Decodes a Display String's octets, refusing invalid UTF-8 and keeping a leading BOM. */
const UTF8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/** Each lowercase hex digit's value, and -1 for every other ASCII character. */
const LOWER_HEX_VALUE: Int8Array = buildHexValues();

/**
 * @returns The table behind `LOWER_HEX_VALUE`
 */
function buildHexValues(): Int8Array {
	let table = new Int8Array(128).fill(-1);
	for (let index = 0; index < 16; index++) table["0123456789abcdef".charCodeAt(index)] = index;
	return table;
}

/**
 * The parser's position in the field value, and the first failure it met.
 */
class Cursor {
	readonly text: string;
	readonly length: number;
	position = 0;
	error: StructuredFieldParseError | null = null;

	/**
	 * @param text - The field value, several lines already joined with `,`
	 */
	constructor(text: string) {
		this.text = text;
		this.length = text.length;
	}

	/** @returns The next character's code without consuming it, `NaN` at the end */
	peek(): number {
		return this.text.charCodeAt(this.position);
	}

	/** Skips spaces, the only whitespace allowed between most tokens. */
	skipSpaces(): void {
		while (this.text.charCodeAt(this.position) === 0x20) this.position++;
	}

	/** Skips optional whitespace (spaces and tabs), allowed around List and Dictionary commas. */
	skipOWS(): void {
		let code = this.text.charCodeAt(this.position);
		while (code === 0x20 || code === 0x09) code = this.text.charCodeAt(++this.position);
	}

	/**
	 * Records the failure and returns the marker, so a step writes `return cursor.fail(…)`.
	 *
	 * @param message - Why parsing stopped
	 * @returns The failure marker
	 */
	fail(message: string): typeof FAILED {
		this.error ??= new StructuredFieldParseError(message, this.position);
		return FAILED;
	}
}

/**
 * Parses a field value as its definition's top-level type (RFC 9651 section 4.2).
 *
 * @param text - The field value, several field lines joined with `,`
 * @param type - The top-level type the field's definition fixes
 * @returns The model, or where the text stops being valid
 */
export function parseField<Type extends SF.FieldType>(
	text: string,
	type: Type,
): Result<SF.ValueOf[Type], StructuredFieldParseError> {
	let cursor = new Cursor(text);
	let invalid = NON_ASCII.exec(text);
	if (invalid) {
		cursor.position = invalid.index;
		cursor.fail("Field value contains a character outside visible ASCII");
		return failure(cursor.error ?? new StructuredFieldParseError("Invalid field", 0));
	}

	cursor.skipSpaces();
	let value: Step<SF.ValueOf[SF.FieldType]>;
	if (type === "list") value = parseList(cursor);
	else if (type === "dictionary") value = parseDictionary(cursor);
	else value = parseItem(cursor);

	if (value !== FAILED) {
		cursor.skipSpaces();
		if (cursor.position < cursor.length) {
			value = cursor.fail("Unexpected character after the field value");
		}
	}

	if (value === FAILED) {
		return failure(cursor.error ?? new StructuredFieldParseError("Invalid field", cursor.position));
	}
	return success(value as SF.ValueOf[Type]);
}

/**
 * Consumes the `,` between two List or Dictionary members and the whitespace around it.
 *
 * @param cursor - The parser state, just past a member
 * @param kind - `List` or `Dictionary`, for the failure message
 * @returns Whether another member follows; `false` with the cursor at the end, or the
 *   failure marker
 */
function parseSeparator(cursor: Cursor, kind: string): Step<boolean> {
	cursor.skipOWS();
	if (cursor.position >= cursor.length) return false;
	if (cursor.text.charCodeAt(cursor.position++) !== 0x2c) {
		return cursor.fail(`Expected \`,\` between ${kind} members`);
	}
	cursor.skipOWS();
	if (cursor.position >= cursor.length) {
		return cursor.fail(`Trailing \`,\` after the last ${kind} member`);
	}
	return true;
}

/**
 * Parses a List (section 4.2.1); a trailing comma fails, an empty value is an empty List.
 *
 * @param cursor - The parser state
 * @returns The members in field order
 */
function parseList(cursor: Cursor): Step<SF.List> {
	let members: SF.List = [];
	while (cursor.position < cursor.length) {
		let member = parseMember(cursor);
		if (member === FAILED) return FAILED;
		members.push(member);

		let more = parseSeparator(cursor, "List");
		if (more !== true) return more === false ? members : FAILED;
	}
	return members;
}

/**
 * Parses a Dictionary (section 4.2.2). A key without `=` is the Boolean `true`, and a
 * repeated key overwrites the earlier value in the earlier position, which assignment onto
 * a null-prototype object does by itself.
 *
 * @param cursor - The parser state
 * @returns The members keyed in field order
 */
function parseDictionary(cursor: Cursor): Step<SF.Dictionary> {
	let dictionary: SF.Dictionary = Object.create(null);
	while (cursor.position < cursor.length) {
		let key = parseKey(cursor);
		if (key === FAILED) return FAILED;

		let member: Step<SF.Member>;
		if (cursor.peek() === 0x3d) {
			cursor.position++;
			member = parseMember(cursor);
		} else {
			let params = parseParameters(cursor);
			member = params === FAILED ? FAILED : { value: true, params };
		}
		if (member === FAILED) return FAILED;
		dictionary[key] = member;

		let more = parseSeparator(cursor, "Dictionary");
		if (more !== true) return more === false ? dictionary : FAILED;
	}
	return dictionary;
}

/**
 * Parses an Item or an Inner List, whichever the next character starts.
 *
 * @param cursor - The parser state
 * @returns The member
 */
function parseMember(cursor: Cursor): Step<SF.Member> {
	return cursor.peek() === 0x28 ? parseInnerList(cursor) : parseItem(cursor);
}

/**
 * Parses an Inner List (section 4.2.1.2): items separated by spaces inside parentheses,
 * then the list's own parameters.
 *
 * @param cursor - The parser state
 * @returns The Inner List
 */
function parseInnerList(cursor: Cursor): Step<SF.InnerList> {
	cursor.position++;
	let items: SF.Item[] = [];
	while (cursor.position < cursor.length) {
		cursor.skipSpaces();
		if (cursor.peek() === 0x29) {
			cursor.position++;
			let params = parseParameters(cursor);
			if (params === FAILED) return FAILED;
			return { items, params };
		}

		let item = parseItem(cursor);
		if (item === FAILED) return FAILED;
		items.push(item);

		let after = cursor.peek();
		if (after !== 0x20 && after !== 0x29) {
			return cursor.fail("Expected a space or `)` in Inner List");
		}
	}
	return cursor.fail("Inner List is missing its closing `)`");
}

/**
 * Parses an Item (section 4.2.3): a bare item, then its parameters.
 *
 * @param cursor - The parser state
 * @returns The Item
 */
function parseItem(cursor: Cursor): Step<SF.Item> {
	let value = parseBareItem(cursor);
	if (value === FAILED) return FAILED;
	let params = parseParameters(cursor);
	if (params === FAILED) return FAILED;
	return { value, params };
}

/**
 * Parses Parameters (section 4.2.3.2); a key without `=` is the Boolean `true`, and a
 * repeated key overwrites the earlier value in the earlier position.
 *
 * @param cursor - The parser state
 * @returns The parameters in field order, on a null-prototype object
 */
function parseParameters(cursor: Cursor): Step<SF.Parameters> {
	let params: SF.Parameters = Object.create(null);
	while (cursor.peek() === 0x3b) {
		cursor.position++;
		cursor.skipSpaces();
		let key = parseKey(cursor);
		if (key === FAILED) return FAILED;

		let value: Step<SF.BareItem> = true;
		if (cursor.peek() === 0x3d) {
			cursor.position++;
			value = parseBareItem(cursor);
			if (value === FAILED) return FAILED;
		}
		params[key] = value;
	}
	return params;
}

/**
 * Parses a key (section 4.2.3.3): a lowercase letter or `*`, then lowercase letters,
 * digits, `_`, `-`, `.` and `*`.
 *
 * @param cursor - The parser state
 * @returns The key
 */
function parseKey(cursor: Cursor): Step<string> {
	let text = cursor.text;
	let start = cursor.position;
	if (!(CHAR_CLASS[text.charCodeAt(start)]! & KEY_START)) {
		return cursor.fail("Key must start with a lowercase letter or `*`");
	}
	let end = start + 1;
	while (CHAR_CLASS[text.charCodeAt(end)]! & KEY_CHAR) end++;
	cursor.position = end;
	return text.slice(start, end);
}

/**
 * Parses a bare item (section 4.2.3.1), choosing the type from its first character.
 *
 * @param cursor - The parser state
 * @returns The bare item
 */
function parseBareItem(cursor: Cursor): Step<SF.BareItem> {
	let code = cursor.peek();
	if (code === 0x2d || CHAR_CLASS[code]! & DIGIT) return parseNumber(cursor);
	if (code === 0x22) return parseString(cursor);
	if (CHAR_CLASS[code]! & TOKEN_START) return parseToken(cursor);
	if (code === 0x3a) return parseByteSequence(cursor);
	if (code === 0x3f) return parseBoolean(cursor);
	if (code === 0x40) return parseDate(cursor);
	if (code === 0x25) return parseDisplayString(cursor);
	return cursor.fail("Expected a bare item");
}

/**
 * Parses an Integer or Decimal (section 4.2.4): at most 15 digits for an Integer, at most
 * 12 integer and 3 fractional digits for a Decimal. Negative zero reads as zero. An
 * Integer accumulates exactly, since fifteen digits stay below 2^53.
 *
 * @param cursor - The parser state
 * @returns A `number` for an Integer, a `Decimal` for a Decimal
 */
function parseNumber(cursor: Cursor): Step<number | Decimal> {
	let text = cursor.text;
	let sign = 1;
	if (text.charCodeAt(cursor.position) === 0x2d) {
		cursor.position++;
		sign = -1;
	}
	let start = cursor.position;
	if (!(CHAR_CLASS[text.charCodeAt(start)]! & DIGIT)) return cursor.fail("Expected a digit");

	let integer = 0;
	let position = start;
	let code = text.charCodeAt(position);
	while (CHAR_CLASS[code]! & DIGIT) {
		integer = integer * 10 + (code - 0x30);
		position++;
		if (position - start > 15) {
			cursor.position = position;
			return cursor.fail("Integer has more than 15 digits");
		}
		code = text.charCodeAt(position);
	}
	if (code !== 0x2e) {
		cursor.position = position;
		return sign * integer + 0;
	}

	if (position - start > 12) {
		cursor.position = position;
		return cursor.fail("Decimal has more than 12 integer digits");
	}
	let dot = position;
	position++;
	while (CHAR_CLASS[text.charCodeAt(position)]! & DIGIT) {
		position++;
		if (position - start > 16) {
			cursor.position = position;
			return cursor.fail("Decimal has too many digits");
		}
	}
	cursor.position = position;
	if (position === dot + 1) return cursor.fail("Decimal ends with `.`");
	if (position - dot - 1 > 3) return cursor.fail("Decimal has more than 3 fractional digits");
	return new Decimal(sign * Number(text.slice(start, position)) + 0);
}

/**
 * Parses a String (section 4.2.5): visible ASCII and space between double quotes, with
 * only `"` and `\` escaped. Runs without escapes are sliced from the field whole.
 *
 * @param cursor - The parser state
 * @returns The unescaped string
 */
function parseString(cursor: Cursor): Step<string> {
	let text = cursor.text;
	let length = cursor.length;
	let position = cursor.position + 1;
	let runStart = position;
	let output = "";
	while (position < length) {
		let code = text.charCodeAt(position++);
		if (code === 0x22) {
			cursor.position = position;
			return output + text.slice(runStart, position - 1);
		}
		if (code === 0x5c) {
			output += text.slice(runStart, position - 1);
			if (position >= length) {
				cursor.position = position;
				return cursor.fail("String ends inside an escape");
			}
			let escaped = text.charCodeAt(position++);
			if (escaped !== 0x22 && escaped !== 0x5c) {
				cursor.position = position;
				return cursor.fail("Invalid escape in String");
			}
			output += escaped === 0x22 ? '"' : "\\";
			runStart = position;
		} else if (code < 0x20 || code > 0x7e) {
			cursor.position = position;
			return cursor.fail("String contains a character outside visible ASCII");
		}
	}
	cursor.position = position;
	return cursor.fail('String is missing its closing `"`');
}

/**
 * Parses a Token (section 4.2.6).
 *
 * @param cursor - The parser state
 * @returns The Token
 */
function parseToken(cursor: Cursor): Step<Token> {
	let text = cursor.text;
	let start = cursor.position;
	let end = start + 1;
	while (CHAR_CLASS[text.charCodeAt(end)]! & TOKEN_CHAR) end++;
	cursor.position = end;
	return new Token(text.slice(start, end));
}

/**
 * Parses a Byte Sequence (section 4.2.7): base64 between colons.
 *
 * @param cursor - The parser state
 * @returns The bytes
 */
function parseByteSequence(cursor: Cursor): Step<Uint8Array> {
	cursor.position++;
	let end = cursor.text.indexOf(":", cursor.position);
	if (end === -1) return cursor.fail("Byte Sequence is missing its closing `:`");
	let content = cursor.text.slice(cursor.position, end);
	if (!BASE64_CONTENT.test(content)) return cursor.fail("Byte Sequence is not base64");
	let bytes = decodeBase64(content);
	if (bytes === null) return cursor.fail("Byte Sequence is not valid base64");
	cursor.position = end + 1;
	return bytes;
}

/**
 * Parses a Boolean (section 4.2.8): `?1` or `?0`.
 *
 * @param cursor - The parser state
 * @returns The Boolean
 */
function parseBoolean(cursor: Cursor): Step<boolean> {
	let code = cursor.text.charCodeAt(++cursor.position);
	if (code === 0x31 || code === 0x30) {
		cursor.position++;
		return code === 0x31;
	}
	return cursor.fail("Boolean must be `?1` or `?0`");
}

/**
 * Parses a Date (section 4.2.9): `@` and an Integer of seconds since the epoch. A value
 * outside the range a JavaScript `Date` holds fails, which the RFC permits.
 *
 * @param cursor - The parser state
 * @returns The Date
 */
function parseDate(cursor: Cursor): Step<Date> {
	cursor.position++;
	let seconds = parseNumber(cursor);
	if (seconds === FAILED) return FAILED;
	if (typeof seconds !== "number") return cursor.fail("Date must be an Integer");
	let date = new Date(seconds * 1000);
	if (Number.isNaN(date.getTime())) return cursor.fail("Date is outside the supported range");
	return date;
}

/**
 * Parses a Display String (section 4.2.10): `%"`, visible ASCII with UTF-8 octets
 * percent-encoded in lowercase hex, and `"`. Invalid UTF-8 fails.
 *
 * @param cursor - The parser state
 * @returns The Display String
 */
function parseDisplayString(cursor: Cursor): Step<DisplayString> {
	let text = cursor.text;
	let length = cursor.length;
	let position = cursor.position + 2;
	if (text.charCodeAt(position - 1) !== 0x22) {
		cursor.position = position;
		return cursor.fail('Display String must start with `%"`');
	}
	let octets = new Uint8Array(Math.max(length - position, 0));
	let count = 0;
	while (position < length) {
		let code = text.charCodeAt(position++);
		if (code < 0x20 || code > 0x7e) {
			cursor.position = position;
			return cursor.fail("Display String contains a character outside visible ASCII");
		}
		if (code === 0x25) {
			let high = LOWER_HEX_VALUE[text.charCodeAt(position)]!;
			let low = LOWER_HEX_VALUE[text.charCodeAt(position + 1)]!;
			if (!(high >= 0 && low >= 0)) {
				cursor.position = position;
				return cursor.fail("Display String escape must be lowercase hex");
			}
			octets[count++] = (high << 4) | low;
			position += 2;
		} else if (code === 0x22) {
			cursor.position = position;
			let decoded = decodeUtf8(octets.subarray(0, count));
			if (decoded === null) return cursor.fail("Display String is not valid UTF-8");
			return new DisplayString(decoded);
		} else {
			octets[count++] = code;
		}
	}
	cursor.position = position;
	return cursor.fail('Display String is missing its closing `"`');
}

/**
 * Decodes UTF-8 octets strictly.
 *
 * @param octets - The decoded percent-escapes and literal characters
 * @returns The text, or `null` for an invalid sequence
 */
function decodeUtf8(octets: Uint8Array): string | null {
	try {
		return UTF8.decode(octets);
	} catch {
		return null;
	}
}
