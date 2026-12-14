import { Readable } from "node:stream";

/**
 * Every case the CSV benchmarks time: reading small and large exports into objects or
 * arrays, quoted fields with commas, quotes and line breaks, writing rows as one string, and
 * streaming an export, against papaparse, csv-parse, csv-stringify, d3-dsv and fast-csv.
 * `bun run bench --only csv` reads this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { format as fastFormat } from "@fast-csv/format";
import { parseString as fastParse } from "@fast-csv/parse";
import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import { parse as csvParse } from "csv-parse/sync";
import { stringify as csvStringifyStream } from "csv-stringify";
import { stringify as csvStringify } from "csv-stringify/sync";
import { csvFormat, csvFormatRows, csvParse as d3Parse, csvParseRows as d3ParseRows } from "d3-dsv";
import Papa from "papaparse";

import { parse, streamify, stringify } from "../src/index.js";

import type { Order } from "./corpus.js";

import { COLUMNS, orders, records, text } from "./corpus.js";

/** Orders in the small file, a typical upload from a spreadsheet. */
const SMALL = 100;

/** Reads of the small file per timed call, which bring the call to about a millisecond. */
const TIMES = 100;

/** Orders in the large files and writes. */
const LARGE = 50_000;

/** The columns every writer is told to emit, in order. */
const ORDER_COLUMNS = COLUMNS.map((key) => ({ key }));

/**
 * Reads a byte or string stream to the end as text, decoding bytes as UTF-8.
 *
 * @param stream - A web or Node stream of chunks
 * @returns The whole text
 */
async function drain(stream: AsyncIterable<Uint8Array | string>): Promise<string> {
	let decoder = new TextDecoder();
	let out = "";
	for await (let chunk of stream) {
		out += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
	}
	return out + decoder.decode();
}

/**
 * Collects the rows fast-csv emits for `source`.
 *
 * @param source - CSV text
 * @param headers - Whether the first record names the keys
 * @returns The rows, once the parser ends
 */
function fastRows(source: string, headers: boolean): Promise<unknown[]> {
	return new Promise((resolve, reject) => {
		let rows: unknown[] = [];
		fastParse(source, { headers })
			.on("data", (row: unknown) => rows.push(row))
			.on("error", reject)
			.on("end", () => resolve(rows));
	});
}

/**
 * The libraries that read CSV text, with `header` choosing objects or arrays.
 *
 * @param header - Whether the first record names the keys
 * @returns One library per reader
 */
function readers(header: boolean) {
	return [
		{
			name: "@sdxc/csv",
			run: (input: string) =>
				header ? unwrap(parse(input)).rows : unwrap(parse(input, { header: false })).rows,
		},
		{
			name: "papaparse",
			package: "papaparse",
			run: (input: string) => Papa.parse(input, { header, skipEmptyLines: true }).data,
		},
		{
			name: "csv-parse",
			package: "csv-parse",
			run: (input: string) => csvParse(input, { columns: header }) as unknown[],
		},
		{
			name: "d3-dsv",
			package: "d3-dsv",
			run: (input: string) => (header ? [...d3Parse(input)] : d3ParseRows(input)),
		},
		{
			name: "fast-csv",
			package: "@fast-csv/parse",
			run: (input: string) => fastRows(input, header),
		},
	];
}

/** Reading a 100-order upload into objects keyed by the header, `TIMES` times per call. */
const PARSE_SMALL: BenchCase = defineCase({
	name: "parse 100 rows to objects ×100",
	input: () => text(orders(SMALL, false)),
	libraries: readers(true).map((library) => ({
		...library,
		run: async (input: string) => {
			let rows: unknown;
			for (let call = 0; call < TIMES; call += 1) rows = await library.run(input);
			return rows;
		},
	})),
});

/** Reading a 50,000-order export into objects keyed by the header. */
const PARSE_OBJECTS: BenchCase = defineCase({
	name: "parse 50k rows to objects",
	input: () => text(orders(LARGE, false)),
	libraries: readers(true),
});

/** Reading a 50,000-order export into arrays of fields. */
const PARSE_ARRAYS: BenchCase = defineCase({
	name: "parse 50k rows to arrays",
	input: () => text(orders(LARGE, false)),
	libraries: readers(false),
});

/** Reading an export whose notes carry commas, doubled quotes and line breaks. */
const PARSE_QUOTED: BenchCase = defineCase({
	name: "parse 50k quoted rows",
	input: () => text(orders(LARGE, true)),
	libraries: readers(false),
});

/** Writing 50,000 orders as objects under a header record. */
const STRINGIFY_OBJECTS: BenchCase = defineCase({
	name: "stringify 50k objects",
	input: () => orders(LARGE, false),
	libraries: [
		{ name: "@sdxc/csv", run: (rows: Order[]) => unwrap(stringify(rows)) },
		{ name: "papaparse", package: "papaparse", run: (rows: Order[]) => Papa.unparse(rows) },
		{
			name: "csv-stringify",
			package: "csv-stringify",
			run: (rows: Order[]) => csvStringify(rows, { header: true }),
		},
		{ name: "d3-dsv", package: "d3-dsv", run: (rows: Order[]) => csvFormat(rows) },
	],
});

/** Writing 50,000 records whose notes need quoting, as arrays of cells with no header. */
const STRINGIFY_QUOTED: BenchCase = defineCase({
	name: "stringify 50k quoted arrays",
	input: () => records(orders(LARGE, true)),
	libraries: [
		{ name: "@sdxc/csv", run: (rows: (string | number)[][]) => unwrap(stringify(rows)) },
		{
			name: "papaparse",
			package: "papaparse",
			run: (rows: (string | number)[][]) => Papa.unparse(rows),
		},
		{
			name: "csv-stringify",
			package: "csv-stringify",
			run: (rows: (string | number)[][]) => csvStringify(rows),
		},
		{
			name: "d3-dsv",
			package: "d3-dsv",
			run: (rows: (string | number)[][]) => csvFormatRows(rows as unknown as string[][]),
		},
	],
});

/** Streaming 50,000 orders from an iterable source to the end of the stream. */
const STREAM_OBJECTS: BenchCase = defineCase({
	name: "stream 50k objects",
	input: () => orders(LARGE, true),
	libraries: [
		{
			name: "@sdxc/csv",
			run: (rows: Order[]) => drain(streamify(rows, { columns: ORDER_COLUMNS })),
		},
		{
			name: "csv-stringify",
			package: "csv-stringify",
			run: (rows: Order[]) =>
				drain(
					Readable.from(rows).pipe(
						csvStringifyStream({
							header: true,
							columns: [...COLUMNS],
						}),
					),
				),
		},
		{
			name: "fast-csv",
			package: "@fast-csv/format",
			run: (rows: Order[]) =>
				drain(
					Readable.from(rows).pipe(
						fastFormat({
							headers: [...COLUMNS],
							rowDelimiter: "\r\n",
							includeEndRowDelimiter: true,
						}),
					),
				),
		},
	],
});

/**
 * Brings written text to one form, since the writers differ only in the line break they
 * end records with and whether the last record has one.
 *
 * @param value - CSV text
 * @returns The text with LF records and no final line break
 */
function normalizeText(value: string): string {
	return value.replaceAll("\r\n", "\n").replace(/\n$/, "");
}

/**
 * Disqualifies a library whose rows or text differ from this package's.
 *
 * @param output - The library's result
 * @param reference - This package's result
 * @returns Why the outputs differ, or `undefined` when they match
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (typeof output === "string" && typeof reference === "string") {
		return normalizeText(output) === normalizeText(reference) ? undefined : "different text";
	}
	return JSON.stringify(output) === JSON.stringify(reference) ? undefined : "different rows";
}

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		PARSE_SMALL,
		PARSE_OBJECTS,
		PARSE_ARRAYS,
		PARSE_QUOTED,
		STRINGIFY_OBJECTS,
		STRINGIFY_QUOTED,
		STREAM_OBJECTS,
	],
};
