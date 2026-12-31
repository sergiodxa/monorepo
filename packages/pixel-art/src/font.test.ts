/**
 * Checks where each letter of a text lands, that lines break where a reader expects, and that
 * `measure`, `write` and `pages` always agree on the room a text takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Bitmap } from "./bitmap.js";
import { Font } from "./font.js";
import { Sheet } from "./sheet.js";

const PALETTES = { default: { i: "#101010" }, red: { i: "#d83048" } };

/** A letter from its rows, standing on a baseline some pixels from its top. */
function letter(rows: string[], baseline = rows.length): Bitmap<"i", "red"> {
	return Bitmap.parse(rows, { palettes: PALETTES, anchor: { x: 0, y: baseline } });
}

/** A font whose letters are blocks: two wide, but for `i` and the point, with a `g` that hangs. */
const LETTERS = {
	A: letter(["ii", "ii", "ii"]),
	a: letter(["ii", "ii"]),
	g: letter(["ii", "ii", ".i"], 2),
	i: letter(["i", ".", "i"]),
	"…": letter(["i.i"]),
};
const FONT = new Font(LETTERS);

/** The rows of a bitmap, with a dot where nothing is drawn. */
function rowsOf(bitmap: Bitmap<any, any>): string[] {
	return Array.from({ length: bitmap.height }, (_, y) =>
		Array.from({ length: bitmap.width }, (__, x) => bitmap.get(x, y) ?? ".").join(""),
	);
}

test("letters stand on one line, each with its own width", () => {
	expect(rowsOf(FONT.write("Agi"))).toEqual(["ii....i", "ii.ii..", "ii.ii.i", "....i.."]);
	expect([FONT.height, FONT.baseline]).toEqual([4, 3]);
});

test("a space takes room without a drawing, and a drawn one takes its own", () => {
	expect(FONT.measure("a a").width).toBe(2 + 1 + 3 + 1 + 2);
	let wide = new Font({ ...LETTERS, " ": letter(["....."]) });
	expect(wide.measure("a a").width).toBe(2 + 1 + 5 + 1 + 2);
	expect(wide.measure("a\u00a0a").width).toBe(2 + 1 + 5 + 1 + 2);
});

test("lines break at spaces, and leave them out", () => {
	let box = { maxWidth: 6 };
	expect(FONT.pages("aa aa a", box)).toEqual(["aa\naa\na"]);
	expect(rowsOf(FONT.write("a  a", { maxWidth: 5 }))).toEqual([
		"..",
		"ii",
		"ii",
		"..",
		"..",
		"..",
		"ii",
		"ii",
		"..",
	]);
});

test("a fixed space never breaks, and a word longer than a line is cut", () => {
	expect(FONT.pages("i a\u00a0a", { maxWidth: 9 })).toEqual(["i\na\u00a0a"]);
	expect(FONT.pages("i aaaaa", { maxWidth: 5 })).toEqual(["i\naa\naa\na"]);
});

test("line breaks of the text stay, empty lines too", () => {
	expect(FONT.pages("a\r\n\na", {})).toEqual(["a\n\na"]);
	expect(FONT.measure("a\n\na").height).toBe(4 * 3 + 2);
});

test("text past the height is marked, and the mark fits", () => {
	let box = { maxWidth: 8, maxHeight: 9 };
	let written = FONT.write("aaa aaa aaa", box);
	expect([written.width, written.height]).toEqual([8, 9]);
	expect(rowsOf(written)[7]).toBe("ii.i.i..");
	expect(FONT.write("aaa aaa", box).height).toBe(9);
	expect(rowsOf(FONT.write("aaa aaa", box))[7]).toBe("ii.ii.ii");
});

test("a font without the mark ends in points, or in nothing", () => {
	let { "…": _, ...plain } = LETTERS;
	let points = new Font({ ...plain, ".": letter(["i"]) });
	expect(rowsOf(points.write("aa aa", { maxWidth: 8, maxHeight: 4 }))[2]).toBe("ii.i.i.i");
	expect(rowsOf(new Font(plain).write("aa aa", { maxWidth: 8, maxHeight: 4 }))[2]).toBe("ii.ii");
});

test("measure says the size of what write gives", () => {
	let texts = ["", " ", "a", "Agi gi", "aa aaaa iii\nAg", "a  i   A", "iiiiiiiiiiii a"];
	let boxes: Font.Box[] = [{}, { maxWidth: 7 }, { maxWidth: 12, maxHeight: 9 }, { maxHeight: 4 }];
	for (let text of texts)
		for (let box of boxes) {
			let { height, width } = FONT.write(text, box);
			expect(FONT.measure(text, box)).toEqual({ width, height });
			expect(width).toBeLessThanOrEqual(box.maxWidth ?? Infinity);
			expect(height).toBeLessThanOrEqual(box.maxHeight ?? Infinity);
		}
});

test("pages lose no letter, fit the box and stay as they are when written", () => {
	let text = "Aa gi aaaa iiiiiiiii A\n\ngggg a i";
	let box = { maxWidth: 11, maxHeight: 9 };
	let pages = FONT.pages(text, box);
	expect(pages.join("").replace(/\s/g, "")).toBe(text.replace(/\s/g, ""));
	for (let page of pages) {
		expect(FONT.pages(page, box)).toEqual([page]);
		expect(FONT.measure(page, box).height).toBeLessThanOrEqual(9);
	}
});

test("lines go to a side or to the middle", () => {
	let rows = (align: "center" | "right") => rowsOf(FONT.write("aa\ni", { align }))[7];
	expect(rows("right")).toBe("....i");
	expect(rows("center")).toBe("..i..");
});

test("a text changes color as any bitmap", () => {
	let text = FONT.write("a");
	expect(text.recolor("red").colors.i).toBe("#d83048");
	let red = new Font({ a: LETTERS.a.recolor("red") });
	expect(red.write("a").colors.i).toBe("#d83048");
	expect(red.write("a").recolor("default").colors.i).toBe("#101010");
});

test("a letter it lacks throws, or draws the one for it", () => {
	expect(FONT.has("Aga i…\n")).toBe(true);
	expect(FONT.has("Az")).toBe(false);
	expect(() => FONT.measure("z")).toThrow('no letter "z"');
	let boxed = new Font(LETTERS, { missing: letter(["iiii"]) });
	expect(boxed.measure("z").width).toBe(4);
	expect(boxed.has("z")).toBe(false);
});

test("an accent is one letter however it was typed", () => {
	let font = new Font({ "e\u0301": LETTERS.a });
	expect(font.has("\u00e9e\u0301")).toBe(true);
	expect(font.measure("e\u0301").width).toBe(2);
});

test("letters whose anchor is not whole land in the same pixel when measured", () => {
	let font = new Font({
		a: Bitmap.parse(["ii"], { palettes: PALETTES, anchor: { x: 0.5, y: 0.5 } }),
	});
	expect(rowsOf(font.write("aa"))).toEqual(["ii.ii"]);
});

test("it refuses letters and boxes it cannot use", () => {
	expect(() => new Font({})).toThrow("needs a letter");
	expect(() => new Font({ ab: LETTERS.a })).toThrow("one character");
	let other = Bitmap.parse(["i"], { palettes: { default: { i: "#ffffff" } } });
	expect(() => new Font({ a: LETTERS.a, b: other as unknown as typeof LETTERS.a })).toThrow(
		"other colors",
	);
	expect(() => FONT.write("a", { maxWidth: 1 })).toThrow("2 wide");
	expect(() => FONT.write("a", { maxHeight: 3 })).toThrow("4 tall");
	expect(() => FONT.write("a", { maxWidth: 1.5 })).toThrow("whole number");
	expect(() => new Font(LETTERS, { gap: -1 })).toThrow("gap");
});

test("a sheet takes all of its letters", () => {
	let sheet = new Sheet({ font: FONT });
	let regions = Array.from(FONT, ([, bitmap]) => sheet.region(bitmap));
	expect(regions.map(({ width }) => width)).toEqual([2, 2, 2, 1, 3]);
});
