/**
 * Writes a JavaScript value as YAML in the block style, over the same subset the
 * parser reads, so `parse(stringify(value))` returns the value it started from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { YAMLStringifyError } from "./errors.js";
import { resolvePlain } from "./scalars.js";

/**
 * Settings for one serialization.
 */
export interface StringifyOptions {
	/**
	 * Spaces each nesting level adds. Defaults to 2.
	 */
	indent?: number;
}

/**
 * The state of one serialization: the lines written so far, each already carrying its
 * full indentation, and the path to the value being written.
 */
interface Writer {
	lines: string[];
	/**
	 * The spaces one mapping level adds, repeated once per serialization.
	 */
	pad: string;
	seen: Set<object>;
	/**
	 * Keys and indexes from the root to the value being written, joined only when an error
	 * reports where it happened.
	 */
	path: (string | number)[];
}

/**
 * A scalar written out: `head` goes on the line its key or dash opens, and `body`
 * carries a block scalar's lines beneath it, without their indentation.
 */
interface Scalar {
	head: string;
	body: string[] | null;
}

/**
 * The escapes a double-quoted scalar spells out, for the control characters that
 * would otherwise be written as a hexadecimal escape.
 */
const ESCAPES: Record<string, string> = {
	"\b": "\\b",
	"\t": "\\t",
	"\n": "\\n",
	"\v": "\\v",
	"\f": "\\f",
	"\r": "\\r",
};

/**
 * Matches a string opening on a character a plain scalar may not open with, since YAML
 * reads each of them as the start of something other than text.
 */
const OPENER = /^[#&*!|>'"%@`,[\]{}?:]/;

/**
 * Writes a value as a YAML document, ending in a line break.
 *
 * Values follow `JSON.stringify`: a `toJSON` method is used when present, an
 * `undefined` object entry is dropped, and an `undefined` array entry becomes
 * `null`. Infinities and `NaN`, which JSON cannot write, become `.inf` and `.nan`.
 *
 * @param value - The value to write
 * @param options - Serialization settings
 * @returns The YAML text, or a failure for a value with no representation
 * @example
 * stringify({ title: "Hello", tags: ["remix"] });
 */
export function stringify(
	value: unknown,
	options?: StringifyOptions,
): Result<string, YAMLStringifyError> {
	let pad = " ".repeat(options?.indent ?? 2);
	let writer: Writer = { lines: [], pad, seen: new Set(), path: [] };

	try {
		let resolved = unwrap(value, writer);

		if (isCollection(resolved) && writeCollection(writer, resolved, "", "") > 0) {
			return success(`${writer.lines.join("\n")}\n`);
		}

		/**
		 * A block scalar standing as the whole document still needs its content indented,
		 * since no key or dash above it supplies the indentation the parser reads it by.
		 */
		let scalar = writeScalar(resolved);
		writer.lines.push(scalar.head);
		if (scalar.body) pushBody(writer, scalar.body, pad);

		return success(`${writer.lines.join("\n")}\n`);
	} catch (error) {
		if (error instanceof YAMLStringifyError) return failure(error);
		throw error;
	}
}

/**
 * Whether a resolved value is an object or array, which is written over lines of its
 * own rather than as a scalar after its key or dash.
 *
 * @param value - A value `unwrap` returned
 * @returns `true` for an object or array
 */
function isCollection(value: null | boolean | number | string | object): value is object {
	return typeof value === "object" && value !== null;
}

/**
 * Writes the entries of an object or array, the first one's line opening with `first`
 * and every other line with `prefix`, and counts the entries written.
 *
 * An object whose every entry is dropped writes nothing and counts zero, so its parent
 * writes `{}` in its place.
 *
 * @param writer - The serialization being written
 * @param value - The object or array to write
 * @param prefix - Indentation of the collection's own lines
 * @param first - What the first line opens with in place of `prefix`, which a sequence
 * entry sets to its dash so a mapping keeps its first key on the dash's line
 * @returns How many entries were written
 */
function writeCollection(writer: Writer, value: object, prefix: string, first: string): number {
	if (writer.seen.has(value)) {
		throw new YAMLStringifyError("Converting circular structure to YAML", writer.path.join("."));
	}

	writer.seen.add(value);
	let written = Array.isArray(value)
		? writeSequence(writer, value, prefix, first)
		: writeMapping(writer, value as Record<string, unknown>, prefix, first);
	writer.seen.delete(value);

	return written;
}

/**
 * Writes a mapping's entries, dropping the ones `JSON.stringify` would drop.
 *
 * @param writer - The serialization being written
 * @param value - The object to write
 * @param prefix - Indentation of the mapping's keys
 * @param first - What the first key's line opens with in place of `prefix`
 * @returns How many entries were written
 */
function writeMapping(
	writer: Writer,
	value: Record<string, unknown>,
	prefix: string,
	first: string,
): number {
	let written = 0;

	for (let key of Object.keys(value)) {
		let entry = value[key];
		if (entry === undefined || typeof entry === "function" || typeof entry === "symbol") continue;

		let lead = `${written++ === 0 ? first : prefix}${writeKey(key)}:`;
		writeEntry(writer, key, entry, lead, prefix + writer.pad, false);
	}

	return written;
}

/**
 * Writes a sequence's entries, turning the ones `JSON.stringify` drops into `null`.
 *
 * Continuation lines line up under the text after the dash, which is what lets a
 * mapping keep its first key on the dash's own line.
 *
 * @param writer - The serialization being written
 * @param value - The array to write
 * @param prefix - Indentation of the sequence's dashes
 * @param first - What the first dash's line opens with in place of `prefix`
 * @returns How many entries were written
 */
function writeSequence(writer: Writer, value: unknown[], prefix: string, first: string): number {
	for (let index = 0; index < value.length; index++) {
		let lead = `${index === 0 ? first : prefix}-`;
		writeEntry(writer, index, value[index], lead, `${prefix}  `, true);
	}

	return value.length;
}

/**
 * Writes one mapping or sequence entry after its `lead`, the key and colon or the dash.
 *
 * A scalar follows the lead on its line; a collection starts on the next line under a
 * key, or on the dash's own line when `inline`, and one with no entries is written `{}`.
 *
 * @param writer - The serialization being written
 * @param key - The entry's key or index, for the path an error reports
 * @param value - The entry's value
 * @param lead - The line's text up to the value, indentation included
 * @param inner - Indentation of the lines beneath the lead
 * @param inline - Whether a collection's first line shares the lead's line
 */
function writeEntry(
	writer: Writer,
	key: string | number,
	value: unknown,
	lead: string,
	inner: string,
	inline: boolean,
): void {
	writer.path.push(key);
	let resolved = unwrap(value, writer);

	if (isCollection(resolved) && !(Array.isArray(resolved) && resolved.length === 0)) {
		/**
		 * A collection that writes nothing leaves `slot` at the end of the lines, or at its
		 * own key, and `{}` lands there either way.
		 */
		let slot = writer.lines.length;
		if (!inline) writer.lines.push(lead);
		if (writeCollection(writer, resolved, inner, inline ? `${lead} ` : inner) === 0) {
			writer.lines[slot] = `${lead} {}`;
		}
	} else {
		let scalar = writeScalar(resolved);
		writer.lines.push(`${lead} ${scalar.head}`);
		if (scalar.body) pushBody(writer, scalar.body, inner);
	}

	writer.path.pop();
}

/**
 * Writes a block scalar's lines under its header, leaving its empty lines unindented.
 *
 * @param writer - The serialization being written
 * @param body - The block's lines, without indentation
 * @param prefix - Indentation the lines take
 */
function pushBody(writer: Writer, body: string[], prefix: string): void {
	for (let line of body) writer.lines.push(line === "" ? "" : prefix + line);
}

/**
 * Writes a scalar, or an empty collection, as the text its key or dash carries.
 *
 * @param value - A value `unwrap` returned that is not a collection with entries
 * @returns The scalar's head and, for a block, its lines
 */
function writeScalar(value: null | boolean | number | string | object): Scalar {
	if (value === null) return { head: "null", body: null };
	if (typeof value === "boolean") return { head: String(value), body: null };
	if (typeof value === "number") return { head: writeNumber(value), body: null };
	if (typeof value === "string") return writeString(value);

	return { head: Array.isArray(value) ? "[]" : "{}", body: null };
}

/**
 * Reduces a value to one the writer handles, applying `toJSON` where a value has it.
 *
 * @param value - The value to reduce
 * @param writer - The serialization being written, for the path an unwritable type reports
 * @returns The value to write, `null` for one YAML has no notation for
 */
function unwrap(value: unknown, writer: Writer): null | boolean | number | string | object {
	if (value === null || value === undefined) return null;

	if (typeof value === "object" && "toJSON" in value && typeof value.toJSON === "function") {
		return unwrap(value.toJSON() as unknown, writer);
	}

	if (typeof value === "bigint") {
		throw new YAMLStringifyError("A bigint has no YAML representation", writer.path.join("."));
	}

	if (typeof value === "function" || typeof value === "symbol") return null;
	if (typeof value === "object") return value;

	return value as boolean | number | string;
}

/**
 * Writes a number, including the two YAML has notation for and JSON does not.
 *
 * @param value - The number to write
 * @returns The scalar text
 */
function writeNumber(value: number): string {
	if (Number.isNaN(value)) return ".nan";
	if (value === Number.POSITIVE_INFINITY) return ".inf";
	if (value === Number.NEGATIVE_INFINITY) return "-.inf";
	if (Object.is(value, -0)) return "-0.0";

	return String(value);
}

/**
 * Writes a string plain where that reads back unchanged, as a literal block where
 * it spans lines, and quoted otherwise.
 *
 * @param value - The string to write
 * @returns The scalar's head line and, for a block, its content lines
 */
function writeString(value: string): Scalar {
	if (value.includes("\n")) {
		let block = writeBlock(value);
		if (block) return block;
	}

	if (isPlain(value)) return { head: value, body: null };

	return { head: quote(value), body: null };
}

/**
 * Writes a multi-line string as a literal block, or answers `null` when a block
 * would not read back as the same text.
 *
 * @param value - The string to write
 * @returns The block's lines, or `null` to leave the string to the quoting path
 */
function writeBlock(value: string): Scalar | null {
	let trailing = countTrailingBreaks(value);
	if (trailing > 1) return null;

	let lines = value.slice(0, value.length - trailing).split("\n");
	let readable = lines.every((line, index) => {
		if (/[\t\r]|\s$/.test(line)) return false;
		return index === 0 ? !line.startsWith(" ") && line !== "" : true;
	});

	if (!readable) return null;

	return { head: trailing === 1 ? "|" : "|-", body: lines };
}

/**
 * Counts the line feeds ending a string by walking back from its end, which keeps the
 * cost linear in the length of that run however many breaks the string holds elsewhere.
 */
function countTrailingBreaks(value: string): number {
	let count = 0;
	while (count < value.length && value[value.length - 1 - count] === "\n") count++;
	return count;
}

/**
 * Whether a string reads back as itself when written without quotes.
 *
 * @param value - The string to test
 * @returns `true` when the string is safe to write plain
 */
function isPlain(value: string): boolean {
	if (value === "" || OPENER.test(value)) return false;
	if (!isVisible(value.charCodeAt(0)) || !isVisible(value.charCodeAt(value.length - 1))) {
		if (value !== value.trim()) return false;
	}

	if (value === "---" || value === "..." || value === "-" || value.startsWith("- ")) return false;
	if (value.endsWith(":") || !hasPlainText(value)) return false;

	return resolvePlain(value) === value;
}

/**
 * Whether a character is printable ASCII other than a space, which trimming never
 * removes.
 *
 * @param code - A UTF-16 code unit
 * @returns `true` for a character from `!` to `~`
 */
function isVisible(code: number): boolean {
	return code > 32 && code < 127;
}

/**
 * Whether a string's text stays one plain scalar: no tab or line break, no `: ` that
 * would open a mapping, and no ` #` that would open a comment.
 *
 * @param value - The string to scan
 * @returns `true` when nothing inside the string breaks a plain scalar
 */
function hasPlainText(value: string): boolean {
	return !/[\n\t\r]|: | #/.test(value);
}

/**
 * Writes a key, quoting it under the same rules a scalar follows.
 *
 * @param key - The key to write
 * @returns The key's text
 */
function writeKey(key: string): string {
	return isPlain(key) ? key : quote(key);
}

/**
 * Writes a string as a double-quoted scalar, escaping what YAML reads specially.
 *
 * @param value - The string to write
 * @returns The quoted scalar
 */
function quote(value: string): string {
	let escaped = "";

	for (let char of value) {
		let code = char.codePointAt(0) ?? 0;

		if (char === '"' || char === "\\") escaped += `\\${char}`;
		else if (code < 0x20 || code === 0x7f) {
			escaped += ESCAPES[char] ?? `\\x${code.toString(16).padStart(2, "0")}`;
		} else escaped += char;
	}

	return `"${escaped}"`;
}
