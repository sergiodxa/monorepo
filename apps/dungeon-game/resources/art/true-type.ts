/**
 * Writes a TrueType font from letters drawn as grids of pixels, so the page sets real text in them: it
 * wraps, it can be selected and a screen reader reads it. Each pixel is a square of the same size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "./sprite";

/** Font units in one pixel of a letter. */
const UNIT = 128;

/** Pixels in one em: a font size of eight pixels draws the letters at their own size. */
export const EM = 8;

/** Pixels over and under the baseline that every line keeps, together the height of a line. */
export const LINE = { above: 10, below: 2 } as const;

/** A letter: its rows from the top one, and how many pixels over the baseline that one starts. */
export interface Glyph {
	rows: Grid;
	top: number;
}

/** A corner of an outline, in pixels from the baseline up. */
type Point = readonly [x: number, y: number];

/** Collects the numbers of a table in the order a font keeps them, the largest byte first. */
class Bytes {
	#bytes: number[] = [];

	/** How many bytes there are. */
	get length(): number {
		return this.#bytes.length;
	}

	/** Adds numbers of two bytes, signed or not. */
	short(...values: number[]): this {
		for (let value of values) this.#bytes.push((value >> 8) & 255, value & 255);
		return this;
	}

	/** Adds numbers of four bytes. */
	long(...values: number[]): this {
		for (let value of values) this.short(value >>> 16, value & 65535);
		return this;
	}

	/** Adds bytes as they are. */
	raw(values: Iterable<number>): this {
		for (let value of values) this.#bytes.push(value);
		return this;
	}

	/** Fills with zeros up to a multiple of four, where the next piece has to start. */
	pad(): this {
		while (this.length % 4 !== 0) this.#bytes.push(0);
		return this;
	}

	/** The bytes so far. */
	done(): Uint8Array<ArrayBuffer> {
		return Uint8Array.from(this.#bytes);
	}
}

/** The name of a side, by its ends in the order they are walked. */
function keyOf(from: Point, to: Point): string {
	return [...from, ...to].join();
}

/** The numbers of the characters of a text. */
function codesOf(text: string): number[] {
	return Array.from(text, (letter) => letter.charCodeAt(0));
}

/** The four sides of a pixel, walked clockwise as a filled outline has to be. */
function sidesOf(x: number, y: number): Array<readonly [Point, Point]> {
	let [a, b, c, d]: Point[] = [
		[x, y],
		[x, y + 1],
		[x + 1, y + 1],
		[x + 1, y],
	];
	return [
		[a!, b!],
		[b!, c!],
		[c!, d!],
		[d!, a!],
	];
}

/**
 * The outlines around the filled pixels of a letter. A side between two filled pixels is left out, so
 * no seam can show inside a stroke.
 */
export function outlinesOf({ rows, top }: Glyph): Point[][] {
	let sides = new Map<string, readonly [Point, Point]>();
	for (let [row, line] of rows.entries()) {
		for (let x = 0; x < line.length; x++) {
			if (line[x] !== "#") continue;
			for (let [from, to] of sidesOf(x, top - row - 1)) {
				if (!sides.delete(keyOf(to, from))) sides.set(keyOf(from, to), [from, to]);
			}
		}
	}
	let outlines: Point[][] = [];
	for (let first of sides.values()) {
		let outline: Point[] = [];
		let side: readonly [Point, Point] | undefined = first;
		while (side !== undefined) {
			let [from, to]: readonly [Point, Point] = side;
			sides.delete(keyOf(from, to));
			outline.push(from);
			side = [...sides.values()].find(([next]) => next[0] === to[0] && next[1] === to[1]);
		}
		outlines.push(outline.filter((point, index) => isCorner(outline, point, index)));
	}
	return outlines;
}

/** Whether an outline turns at a point, instead of going straight through it. */
function isCorner(outline: Point[], point: Point, index: number): boolean {
	let before = outline.at(index - 1)!;
	let after = outline[(index + 1) % outline.length]!;
	return (
		!(before[0] === point[0] && point[0] === after[0]) &&
		!(before[1] === point[1] && point[1] === after[1])
	);
}

/** The outline of a letter as a font keeps it; nothing at all for one without pixels. */
function drawing(glyph: Glyph): Uint8Array {
	let outlines = outlinesOf(glyph);
	if (outlines.length === 0) return new Uint8Array();
	let points = outlines.flat();
	let [xs, ys] = [points.map(([x]) => x * UNIT), points.map(([, y]) => y * UNIT)];
	let bytes = new Bytes()
		.short(outlines.length)
		.short(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
	let last = -1;
	for (let outline of outlines) bytes.short((last += outline.length));
	bytes.short(0).raw(points.map(() => 1));
	for (let axis of [xs, ys]) {
		bytes.short(...axis.map((value, index) => value - (axis[index - 1] ?? 0)));
	}
	return bytes.pad().done();
}

/** Which letter each character is drawn with, one range for each character. */
function characterMap(characters: number[]): Uint8Array {
	let count = characters.length + 1;
	let power = 2 ** Math.floor(Math.log2(count));
	let ends = [...characters, 65535];
	return new Bytes()
		.short(0, 1, 3, 1)
		.long(12)
		.short(4, 16 + count * 8, 0, count * 2)
		.short(power * 2, Math.log2(power), (count - power) * 2)
		.short(...ends, 0, ...ends)
		.short(...characters.map((character, index) => index + 1 - character), 1)
		.short(...ends.map(() => 0))
		.done();
}

/** The names the font is known by. */
function names(family: string): Uint8Array {
	let texts = [family, "Regular", family, family, "Version 1.0", family.replaceAll(" ", "")];
	let [records, letters] = [new Bytes(), new Bytes()];
	for (let [index, text] of texts.entries()) {
		records.short(3, 1, 0x409, index + 1, text.length * 2, letters.length);
		letters.short(...codesOf(text));
	}
	return new Bytes()
		.short(0, texts.length, 6 + records.length)
		.raw(records.done())
		.raw(letters.done())
		.done();
}

/** The sum of a table's numbers, which tells a damaged one apart. */
function checksum(bytes: Uint8Array): number {
	let sum = 0;
	for (let [index, byte] of bytes.entries()) sum = (sum + byte * 2 ** (24 - (index % 4) * 8)) >>> 0;
	return sum;
}

/** Puts the tables after their index. */
function assemble(tables: ReadonlyArray<readonly [string, Uint8Array]>): Uint8Array<ArrayBuffer> {
	let power = 2 ** Math.floor(Math.log2(tables.length));
	let index = new Bytes()
		.long(0x00010000)
		.short(tables.length, power * 16, Math.log2(power), (tables.length - power) * 16);
	let start = 12 + tables.length * 16;
	let body = new Bytes();
	for (let [tag, table] of tables) {
		index.raw(codesOf(tag));
		index.long(checksum(table), start + body.length, table.length);
		body.raw(table).pad();
	}
	return index.raw(body.done()).done();
}

/**
 * Writes the number that makes the whole font add up to what every font does. It goes inside the head
 * table, whose own sum counts it as zero, so it can only be written at the end.
 */
function balance(font: Uint8Array<ArrayBuffer>, head: number): Uint8Array<ArrayBuffer> {
	let view = new DataView(font.buffer);
	let start = view.getUint32(12 + head * 16 + 8);
	view.setUint32(start + 8, (0xb1b0afba - checksum(font)) >>> 0);
	return font;
}

/**
 * Writes the font. The first letter of the result is an empty box, for characters nobody has drawn;
 * each letter is as wide as its rows, with one pixel after it.
 */
export function writeFont(
	family: string,
	letters: Readonly<Record<string, Glyph>>,
): Uint8Array<ArrayBuffer> {
	let entries = Object.entries(letters)
		.map(([letter, glyph]) => ({ code: letter.codePointAt(0)!, glyph }))
		.sort((one, other) => one.code - other.code);
	let codes = entries.map(({ code }) => code);
	let missing: Glyph = { top: 7, rows: ["####", "#..#", "#..#", "#..#", "#..#", "#..#", "####"] };
	let glyphs = [missing, ...entries.map(({ glyph }) => glyph)];

	let [drawings, places, widths] = [new Bytes(), new Bytes(), new Bytes()];
	for (let glyph of glyphs) {
		let left = glyph.rows.map((row) => row.indexOf("#")).filter((column) => column >= 0);
		places.long(drawings.length);
		drawings.raw(drawing(glyph));
		widths.short((glyph.rows[0]!.length + 1) * UNIT, (Math.min(...left, 99) % 99) * UNIT);
	}
	places.long(drawings.length);

	let [above, below, em] = [LINE.above * UNIT, LINE.below * UNIT, EM * UNIT];
	let widest = Math.max(...glyphs.map(({ rows }) => rows[0]!.length + 1)) * UNIT;
	let box = [0, -below, widest, above];
	let head = new Bytes()
		.long(0x00010000, 0x00010000, 0, 0x5f0f3cf5)
		.short(0b1011, em)
		.long(0, 0, 0, 0)
		.short(...box, 0, EM, 2, 1, 0)
		.done();
	let tables = [
		[
			"OS/2",
			new Bytes()
				.short(4, 5 * UNIT, 400, 5, 0, em / 2, em / 2, 0, UNIT, em / 2, em / 2, 0, em / 2)
				.short(UNIT, 3 * UNIT, 0)
				.raw(new Uint8Array(10))
				.long(1, 0, 0, 0)
				.raw([32, 32, 32, 32])
				.short(
					0b11000000,
					codes[0]!,
					Math.min(65535, codes.at(-1)!),
					above,
					-below,
					0,
					above,
					below,
				)
				.long(1, 0)
				.short(5 * UNIT, 7 * UNIT, 0, 32, 1)
				.done(),
		],
		["cmap", characterMap(codes)],
		["glyf", drawings.done()],
		["head", head],
		[
			"hhea",
			new Bytes()
				.long(0x00010000)
				.short(above, -below, 0, widest, 0, 0, widest, 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length)
				.done(),
		],
		["hmtx", widths.done()],
		["loca", places.done()],
		[
			"maxp",
			new Bytes()
				.long(0x00010000)
				.short(glyphs.length, 128, 16, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)
				.done(),
		],
		["name", names(family)],
		["post", new Bytes().long(0x00030000, 0).short(-UNIT, UNIT).long(0, 0, 0, 0, 0).done()],
	] as const;
	return balance(
		assemble(tables),
		tables.findIndex(([tag]) => tag === "head"),
	);
}
