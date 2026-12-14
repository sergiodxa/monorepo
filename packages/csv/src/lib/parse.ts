/**
 * Reads CSV text into records keyed by the header, or into rows of fields. Every field
 * is a string: typing belongs to the caller's schema, since a guessed number cannot be
 * turned back into the `"007"` it was read from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import platform from "#platform/reader";

import type { RecordBuilder, ReaderPlatform } from "../platform/types.js";

import type { Delimiter, ParseOptions, Parsed, ParseWarning } from "./types.js";

import { CSVParseError } from "./errors.js";

/**
 * The delimiters the reader accepts, checked at runtime for untyped callers.
 */
const DELIMITERS = new Set<string>([",", ";", "\t"]);

/** `"` */
const QUOTE = 0x22;

/** Line feed. */
const LF = 0x0a;

/** Carriage return. */
const CR = 0x0d;

/**
 * Reads CSV text. With `header` (the default) the first record names the keys of every
 * later one; without it each record is an array of fields.
 *
 * Records may end in CRLF, LF or a lone CR, a leading BOM is dropped, and blank lines are
 * skipped. A bare `"` inside an unquoted field is kept and reported in `warnings`.
 *
 * @param source - The CSV text
 * @param options - Reader settings
 * @returns The records and warnings, or the structural problem that stopped the read
 * @example parse("name,city\r\nAna,Lima").data.rows // [{ name: "Ana", city: "Lima" }]
 * @example parse("a;b", { header: false, delimiter: ";" }).data.rows // [["a", "b"]]
 */
export function parse(
	source: string,
	options?: ParseOptions & { header?: true },
): Result<Parsed<Record<string, string>>, CSVParseError>;
export function parse(
	source: string,
	options: ParseOptions & { header: false },
): Result<Parsed<string[]>, CSVParseError>;
export function parse(
	source: string,
	options: ParseOptions = {},
): Result<Parsed<Record<string, string>> | Parsed<string[]>, CSVParseError> {
	let delimiter = options.delimiter ?? ",";
	if (!DELIMITERS.has(delimiter)) {
		return failure(new CSVParseError(`Unknown delimiter ${JSON.stringify(delimiter)}`, 1));
	}
	return read(source, delimiter, options.header !== false, platform);
}

/**
 * Reads every record in one pass, finding the end of an unquoted field either by comparing
 * each character code or through a cursor per boundary (delimiter, quote, CR, LF) kept at its
 * next `indexOf` match. Line numbers are counted only when a warning or failure needs one.
 *
 * A structural problem in the text outranks a field count mismatch found earlier, and a
 * mismatch outranks a duplicate header, so the failure reported is the one an editor fixes
 * first.
 *
 * @param source - The CSV text, possibly starting with a BOM
 * @param delimiter - The field separator
 * @param header - Whether the first record names the keys of every later one
 * @param runtime - How this runtime scans fields and keys records
 * @returns The records and warnings, or the first structural problem
 */
export function read(
	source: string,
	delimiter: Delimiter,
	header: boolean,
	runtime: ReaderPlatform,
): Result<Parsed<Record<string, string>> | Parsed<string[]>, CSVParseError> {
	let scanByCode = runtime.scanByCode;
	let length = source.length;
	let separator = delimiter.charCodeAt(0);
	let index = source.charCodeAt(0) === 0xfeff ? 1 : 0;
	let lines = new LineCounter(source);
	let warnings: ParseWarning[] = [];
	let rows: (string[] | Record<string, string>)[] = [];
	let head: string[] | undefined;
	let headAt = 0;
	let assign = true;
	let build: RecordBuilder | undefined;
	let width = -1;
	let mismatchAt = -1;
	let mismatchCount = 0;
	let fields: string[] = [];
	let recordStart = index;
	let nextDelimiter = -1;
	let nextQuote = -1;
	let nextLF = -1;
	let nextCR = -1;

	while (index < length) {
		let value: string;
		let quoted = source.charCodeAt(index) === QUOTE;

		if (quoted) {
			let open = index;
			let close = source.indexOf('"', index + 1);
			let escaped = false;
			while (close !== -1 && source.charCodeAt(close + 1) === QUOTE) {
				escaped = true;
				close = source.indexOf('"', close + 2);
			}
			if (close === -1) {
				return failure(new CSVParseError("Unterminated quoted field", lines.at(open)));
			}
			value = source.slice(open + 1, close);
			if (escaped) value = value.replaceAll('""', '"');
			index = close + 1;

			let next = source.charCodeAt(index);
			if (index < length && next !== separator && next !== CR && next !== LF) {
				return failure(new CSVParseError("Unexpected text after a closing quote", lines.at(index)));
			}
		} else {
			let end = index;
			let bare = false;
			if (scanByCode) {
				for (; end < length; end += 1) {
					let code = source.charCodeAt(end);
					if (code === separator || code === LF || code === CR) break;
					if (code === QUOTE) bare = true;
				}
			} else {
				if (nextDelimiter < index) nextDelimiter = find(source, delimiter, index);
				if (nextLF < index) nextLF = find(source, "\n", index);
				if (nextCR < index) nextCR = find(source, "\r", index);
				end = nextDelimiter;
				if (nextLF < end) end = nextLF;
				if (nextCR < end) end = nextCR;
				if (nextQuote < index) nextQuote = find(source, '"', index);
				bare = nextQuote < end;
			}
			if (bare) {
				warnings.push({
					line: lines.at(index),
					message: "Bare quote inside an unquoted field kept as text",
				});
			}
			value = source.slice(index, end);
			index = end;
		}

		fields.push(value);

		let next = source.charCodeAt(index);
		if (next === separator) {
			index += 1;
			if (index < length) continue;
			fields.push("");
		} else if (next === CR) index += source.charCodeAt(index + 1) === LF ? 2 : 1;
		else if (next === LF) index += 1;

		if (fields.length !== 1 || quoted || fields[0] !== "") {
			if (width === -1) width = fields.length;
			else if (fields.length !== width && mismatchAt === -1) {
				mismatchAt = recordStart;
				mismatchCount = fields.length;
			}
			if (!header) rows.push(fields);
			else if (head === undefined) {
				head = fields;
				headAt = recordStart;
				assign = !fields.includes("__proto__");
				build = runtime.compileRecord(fields);
			} else if (mismatchAt === -1) {
				rows.push(build ? build(fields) : record(head, fields, assign));
			}
			fields = [];
		} else fields.length = 0;
		recordStart = index;
	}

	if (mismatchAt !== -1) {
		return failure(
			new CSVParseError(`Expected ${width} fields, found ${mismatchCount}`, lines.at(mismatchAt)),
		);
	}

	if (head !== undefined) {
		let seen = new Set<string>();
		for (let name of head) {
			if (seen.has(name)) {
				return failure(
					new CSVParseError(`Duplicate header ${JSON.stringify(name)}`, lines.at(headAt)),
				);
			}
			seen.add(name);
		}
	}

	return success({ rows, warnings } as Parsed<Record<string, string>> | Parsed<string[]>);
}

/**
 * The next index of `search` at or after `from`, or the end of the text when there is none,
 * so a cursor compares below every real boundary.
 *
 * @param source - The CSV text
 * @param search - One boundary character
 * @param from - Where to start looking
 * @returns The boundary's index, or `source.length`
 */
function find(source: string, search: string, from: number): number {
	let found = source.indexOf(search, from);
	return found === -1 ? source.length : found;
}

/**
 * Builds one keyed record. Assignment keeps every record the same shape for the engine; a
 * header naming `__proto__` defines its keys instead, so that name stays an ordinary key.
 *
 * @param head - The header's field names
 * @param fields - The record's fields, as many as the header's
 * @param assign - Whether plain assignment defines every key
 * @returns The record keyed by the header
 */
function record(head: string[], fields: string[], assign: boolean): Record<string, string> {
	if (!assign) return Object.fromEntries(head.map((name, index) => [name, fields[index]!]));
	let row: Record<string, string> = {};
	for (let index = 0; index < head.length; index += 1) row[head[index]!] = fields[index]!;
	return row;
}

/**
 * Turns offsets into the 1-based line an editor shows, counting CRLF, LF and a lone CR as
 * one break each, including the ones inside quoted fields. Lookups resume from the last one,
 * so the warnings of one read cost one pass over the text.
 */
class LineCounter {
	#source: string;
	#offset = 0;
	#line = 1;

	/**
	 * @param source - The text offsets point into
	 */
	constructor(source: string) {
		this.#source = source;
	}

	/**
	 * The line `offset` is on.
	 *
	 * @param offset - An index into the text
	 * @returns The 1-based line number
	 */
	at(offset: number): number {
		if (offset < this.#offset) {
			this.#offset = 0;
			this.#line = 1;
		}
		let source = this.#source;
		let line = this.#line;
		for (let index = this.#offset; index < offset; index += 1) {
			let code = source.charCodeAt(index);
			if (code === LF || (code === CR && source.charCodeAt(index + 1) !== LF)) line += 1;
		}
		this.#offset = offset;
		this.#line = line;
		return line;
	}
}
