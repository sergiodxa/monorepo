/**
 * What the reader answers under every `#platform/reader` variant, written once and run on each
 * runtime: the threads pool, workerd, Chromium and a Bun child process. The cases put unquoted
 * fields against every boundary a scan stops at, bare quotes it must report, and the header
 * names a record builder must keep as own keys.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import type { CSVParseError } from "../lib/errors.js";
import type { Delimiter, Parsed } from "../lib/types.js";

import { parse } from "../lib/parse.js";

/** One way to read text, given the delimiter and whether the first record is a header. */
export type Reader = (
	source: string,
	delimiter: Delimiter,
	header: boolean,
) => Result<Parsed<unknown>, CSVParseError>;

/** Text, reader settings, and the rows and warnings or the failure it must produce. */
export interface ReaderCase {
	name: string;
	source: string;
	delimiter: Delimiter;
	header: boolean;
	expected: unknown;
}

/** Every case, in a fixed order. */
export const READER_CASES: ReaderCase[] = [
	{
		name: "fields ending at a delimiter, CRLF, LF, a lone CR and the end",
		source: "a,b\r\n1,2\n3,4\r5,6",
		delimiter: ",",
		header: false,
		expected: {
			rows: [
				["a", "b"],
				["1", "2"],
				["3", "4"],
				["5", "6"],
			],
			warnings: [],
		},
	},
	{
		name: "a trailing delimiter at the end of the text",
		source: "a,b\r\n1,",
		delimiter: ",",
		header: false,
		expected: {
			rows: [
				["a", "b"],
				["1", ""],
			],
			warnings: [],
		},
	},
	{
		name: "empty unquoted fields between delimiters",
		source: ",,\r\n,,",
		delimiter: ",",
		header: false,
		expected: {
			rows: [
				["", "", ""],
				["", "", ""],
			],
			warnings: [],
		},
	},
	{
		name: "unquoted fields beside quoted ones holding every boundary",
		source: 'id,note\r\n1,"a,b\r\nc""d"\r\n2,plain',
		delimiter: ",",
		header: true,
		expected: {
			rows: [
				[
					["id", "1"],
					["note", 'a,b\r\nc"d'],
				],
				[
					["id", "2"],
					["note", "plain"],
				],
			],
			warnings: [],
		},
	},
	{
		name: "a bare quote in an unquoted field, warned on its own line",
		source: 'a,b\r\n"x\r\ny",5" wide\r\nq"1,q"2',
		delimiter: ",",
		header: false,
		expected: {
			rows: [
				["a", "b"],
				["x\r\ny", '5" wide'],
				['q"1', 'q"2'],
			],
			warnings: [
				{ line: 3, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 4, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 4, message: "Bare quote inside an unquoted field kept as text" },
			],
		},
	},
	{
		name: "blank lines between records",
		source: "a\r\n\r\nb\n\nc",
		delimiter: ",",
		header: false,
		expected: { rows: [["a"], ["b"], ["c"]], warnings: [] },
	},
	{
		name: "semicolon and tab delimiters, other delimiters kept as text",
		source: "a;b,c\r\n1;2\t3",
		delimiter: ";",
		header: false,
		expected: {
			rows: [
				["a", "b,c"],
				["1", "2\t3"],
			],
			warnings: [],
		},
	},
	{
		name: "tab delimiters",
		source: "a\tb\r\n1\t2;3",
		delimiter: "\t",
		header: false,
		expected: {
			rows: [
				["a", "b"],
				["1", "2;3"],
			],
			warnings: [],
		},
	},
	{
		name: "a field count mismatch after a multiline field",
		source: 'a,b\r\n"x\ny",1\r\n2',
		delimiter: ",",
		header: true,
		expected: { error: "Expected 2 fields, found 1 at line 4", line: 4 },
	},
	{
		name: "non-ASCII text in unquoted fields",
		source: "名前,city\r\nInés,Málaga",
		delimiter: ",",
		header: true,
		expected: {
			rows: [
				[
					["名前", "Inés"],
					["city", "Málaga"],
				],
			],
			warnings: [],
		},
	},
	{
		name: "header names a literal would read differently",
		source: '__proto__,"a""b",\u2028,2,1,,\\\r\nw,x,y,z,v,u,t',
		delimiter: ",",
		header: true,
		expected: {
			rows: [
				[
					["1", "v"],
					["2", "z"],
					["__proto__", "w"],
					['a"b', "x"],
					["\u2028", "y"],
					["", "u"],
					["\\", "t"],
				],
			],
			warnings: [],
		},
	},
	{
		name: "header names with quotes, numbers and an empty name",
		source: '"a""b",2,1,,\\,é\r\nx,y,z,v,u,t\r\nx2,y2,z2,v2,u2,t2',
		delimiter: ",",
		header: true,
		expected: {
			rows: [
				[
					["1", "z"],
					["2", "y"],
					['a"b', "x"],
					["", "v"],
					["\\", "u"],
					["é", "t"],
				],
				[
					["1", "z2"],
					["2", "y2"],
					['a"b', "x2"],
					["", "v2"],
					["\\", "u2"],
					["é", "t2"],
				],
			],
			warnings: [],
		},
	},
];

/**
 * Reads through the public `parse`, which takes its runtime from `#platform/reader`.
 *
 * @param source - CSV text
 * @param delimiter - The field separator
 * @param header - Whether the first record names the keys
 * @returns What `parse` returned
 */
export function throughParse(
	source: string,
	delimiter: Delimiter,
	header: boolean,
): Result<Parsed<unknown>, CSVParseError> {
	return header ? parse(source, { delimiter }) : parse(source, { delimiter, header: false });
}

/**
 * The outcome of one case in the shape `expected` records.
 *
 * @param reader - How to read the text
 * @param entry - The case
 * @returns The rows, a record as its own entries, and warnings, or the failure's message and line
 */
export function outcome(reader: Reader, entry: ReaderCase): unknown {
	let result = reader(entry.source, entry.delimiter, entry.header);
	if (result.status === "failure") return { error: result.error.message, line: result.error.line };
	let rows = result.data.rows.map((row) => {
		if (Array.isArray(row)) return row;
		let plain = Object.getPrototypeOf(row) === Object.prototype;
		return plain ? Object.entries(row as object) : "a record with another prototype";
	});
	return { rows, warnings: result.data.warnings };
}
