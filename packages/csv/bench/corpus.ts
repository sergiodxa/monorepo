/**
 * The CSV text and rows the benchmarks read and write, built from a seeded generator so
 * every process and every run times the same bytes: plain exports, exports whose notes carry
 * commas, quotes and line breaks, and the rows a writer turns back into them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * One order as an export writes it: an integer, a decimal and four strings.
 */
export interface Order {
	id: number;
	name: string;
	email: string;
	city: string;
	total: number;
	note: string;
}

/** The column names, in the order every file and row lists them. */
export const COLUMNS = ["id", "name", "email", "city", "total", "note"] as const;

/** First names the generator draws from, accented ones included. */
const NAMES = [
	"Ana",
	"Bruno",
	"Chloé",
	"Dmitri",
	"Emeka",
	"Fatima",
	"Günter",
	"Hiro",
	"Inés",
	"Jun",
];

/** Cities the generator draws from. */
const CITIES = ["Lima", "Málaga", "Osaka", "Lagos", "Berlin", "Quito", "Austin", "Porto"];

/** Notes free of the characters that force quoting. */
const PLAIN_NOTES = ["first order", "gift wrap", "deliver after 6pm", "", "repeat customer"];

/** Notes holding a delimiter, a quote, a line break, or all three. */
const QUOTED_NOTES = [
	"leave at door, ring twice",
	'asked for "express" shipping',
	"line one\nline two",
	'call "Ana", then\nleave it with the neighbour',
	"no note",
];

/**
 * A small linear congruential generator, so the corpus is the same on every runtime.
 *
 * @param seed - The starting state
 * @returns The next pseudo-random integer on each call
 */
function generator(seed: number): () => number {
	let state = seed;
	return () => {
		state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
		return state >>> 8;
	};
}

/**
 * Builds `count` orders, with notes from the quoted list when `quoted` is set.
 *
 * @param count - Number of orders
 * @param quoted - Whether notes carry delimiters, quotes and line breaks
 * @returns The orders, in id order
 */
export function orders(count: number, quoted: boolean): Order[] {
	let next = generator(count + (quoted ? 1 : 0));
	let notes = quoted ? QUOTED_NOTES : PLAIN_NOTES;
	let rows: Order[] = [];
	for (let id = 1; id <= count; id += 1) {
		let name = NAMES[next() % NAMES.length]!;
		rows.push({
			id,
			name,
			email: `${name.toLowerCase()}.${id}@example.com`,
			city: CITIES[next() % CITIES.length]!,
			total: (next() % 100_000) / 100,
			note: notes[next() % notes.length]!,
		});
	}
	return rows;
}

/**
 * The orders as arrays of cells in column order, for writers that take records.
 *
 * @param rows - The orders
 * @returns One array per order
 */
export function records(rows: readonly Order[]): (string | number)[][] {
	return rows.map((row) => COLUMNS.map((column) => row[column]));
}

/**
 * Writes orders as RFC 4180 text with CRLF records under a header, quoting only the fields
 * that need it, as a spreadsheet saves an export.
 *
 * @param rows - The orders
 * @returns The file's text, ending in CRLF
 */
export function text(rows: readonly Order[]): string {
	let lines = [COLUMNS.join(",")];
	for (let row of rows) {
		lines.push(COLUMNS.map((column) => field(String(row[column]))).join(","));
	}
	return `${lines.join("\r\n")}\r\n`;
}

/**
 * Quotes a field holding a comma, a quote or a line break.
 *
 * @param value - The field's text
 * @returns The field as written
 */
function field(value: string): string {
	return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}
