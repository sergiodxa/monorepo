/**
 * Turns cells into RFC 4180 fields and records, shared by the string and stream writers
 * so the bytes a stream sends are exactly the text `stringify` returns for the same rows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Delimiter, WriteOptions } from "./types.js";

import { CSVStringifyError } from "./errors.js";

/**
 * The resolved settings every record is encoded with.
 */
export interface Encoding {
	delimiter: Delimiter;
	bom: boolean;
	escapeFormulas: boolean;
	/** Matches a field holding the delimiter, a quote or a line break, which RFC 4180 quotes. */
	special: RegExp;
}

/**
 * Every record ends in CRLF, as RFC 4180 §2.1 specifies.
 */
export const RECORD_END = "\r\n";

/**
 * The byte order mark Excel reads as "this file is UTF-8".
 */
export const BOM = "﻿";

/**
 * The delimiters the writer accepts, checked at runtime for untyped callers, each with the
 * pattern of characters that force a field into quotes under it.
 */
const DELIMITERS = new Map<string, RegExp>([
	[",", /[,"\r\n]/],
	[";", /[;"\r\n]/],
	["\t", /[\t"\r\n]/],
]);

/**
 * Resolves write options to the settings records are encoded with, rejecting a delimiter
 * outside the three the package supports.
 *
 * @param options - Caller settings
 * @returns The encoding, or why the options cannot be used
 */
export function resolveEncoding(options: WriteOptions): Result<Encoding, CSVStringifyError> {
	let delimiter = options.delimiter ?? ",";
	let special = DELIMITERS.get(delimiter);
	if (!special) {
		return failure(new CSVStringifyError(`Unknown delimiter ${JSON.stringify(delimiter)}`));
	}
	return success({
		delimiter,
		bom: options.bom ?? false,
		escapeFormulas: options.escapeFormulas ?? true,
		special,
	});
}

/**
 * Encodes one record from its cells, CRLF included. A record of a single empty field is
 * written as `""` so a reader tells it apart from a blank line.
 *
 * @param cells - The record's cells, in column order
 * @param encoding - Resolved settings
 * @param row - Index of the row in the input, for errors
 * @param columns - Column names, for errors
 * @returns The encoded record, or an error naming the first cell that has no representation
 */
export function encodeCells(
	cells: readonly unknown[],
	encoding: Encoding,
	row: number | undefined,
	columns: readonly string[],
): string | CSVStringifyError {
	let { delimiter, escapeFormulas, special } = encoding;
	let out = "";
	for (let index = 0; index < cells.length; index += 1) {
		let cell = cells[index];
		let text =
			typeof cell === "string" ? stringField(cell, escapeFormulas, special) : cellText(cell);
		if (text === null) return rejection(cell, row, columns[index] ?? String(index));
		out = index === 0 ? text : `${out}${delimiter}${text}`;
	}
	return cells.length === 1 && out === "" ? `""${RECORD_END}` : out + RECORD_END;
}

/**
 * Encodes the cells an object holds under `keys`, in their order, as `encodeCells` would
 * encode them listed in an array.
 *
 * @param object - One row
 * @param keys - The columns to write
 * @param encoding - Resolved settings
 * @param row - Index of the row in the input, for errors
 * @returns The encoded record, or an error naming the first cell that has no representation
 */
export function encodeObject(
	object: Record<string, unknown>,
	keys: readonly string[],
	encoding: Encoding,
	row: number,
): string | CSVStringifyError {
	let { delimiter, escapeFormulas, special } = encoding;
	let out = "";
	for (let index = 0; index < keys.length; index += 1) {
		let cell = object[keys[index]!];
		let text =
			typeof cell === "string" ? stringField(cell, escapeFormulas, special) : cellText(cell);
		if (text === null) return rejection(cell, row, keys[index]!);
		out = index === 0 ? text : `${out}${delimiter}${text}`;
	}
	return keys.length === 1 && out === "" ? `""${RECORD_END}` : out + RECORD_END;
}

/**
 * The error for a cell that has no representation.
 *
 * @param cell - The rejected value
 * @param row - Index of the row in the input
 * @param column - Key or index of the cell
 * @returns The error to report
 */
function rejection(cell: unknown, row: number | undefined, column: string): CSVStringifyError {
	return new CSVStringifyError(`Cannot write ${describe(cell)}`, { row, column });
}

/**
 * The text a cell other than a string writes, or `null` for a value outside the cell
 * types, an invalid date or a number with no finite value. None of these texts holds a
 * character that needs quoting.
 *
 * @param cell - A value from the input
 * @returns The field text
 */
function cellText(cell: unknown): string | null {
	if (cell === null || cell === undefined) return "";
	if (typeof cell === "number") return Number.isFinite(cell) ? String(cell) : null;
	if (typeof cell === "bigint" || typeof cell === "boolean") return String(cell);
	if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? null : cell.toISOString();
	return null;
}

/**
 * Names a rejected value for an error message.
 *
 * @param cell - The rejected value
 * @returns A short description such as `NaN` or `an object`
 */
function describe(cell: unknown): string {
	if (typeof cell === "number") return String(cell);
	if (cell instanceof Date) return "an invalid Date";
	if (Array.isArray(cell)) return "an array";
	return typeof cell === "object" ? "an object" : `a ${typeof cell}`;
}

/**
 * Writes a string cell as a field. A string a spreadsheet would run as a formula (one
 * starting with `=`, `+`, `-`, `@`, tab or CR, OWASP's CSV injection list) gets a `'`
 * prefix when neutralization is on; strings only, since a number cell's type says it is data.
 *
 * The field is quoted when RFC 4180 requires it (delimiter, quote, line break), and when it
 * has leading or trailing spaces, which some readers trim from unquoted fields.
 *
 * @param text - A string cell
 * @param escapeFormulas - Whether neutralization is on
 * @param special - Matches the characters that force quotes under the delimiter in use
 * @returns The field as written
 */
function stringField(text: string, escapeFormulas: boolean, special: RegExp): string {
	if (text === "") return text;
	let field = text;
	let first = field.charCodeAt(0);
	if (
		escapeFormulas &&
		(first === 0x3d ||
			first === 0x2b ||
			first === 0x2d ||
			first === 0x40 ||
			first === 0x09 ||
			first === 0x0d)
	) {
		field = `'${field}`;
		first = 0x27;
	}
	if (first === 0x20 || field.charCodeAt(field.length - 1) === 0x20 || special.test(field)) {
		return `"${field.replaceAll('"', '""')}"`;
	}
	return field;
}
