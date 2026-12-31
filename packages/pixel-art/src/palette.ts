/**
 * The colors a bitmap wears: named palettes, the number each name has inside the pixels, and the
 * finished RGBA of each number. A drawing keeps numbers only, so changing its colors reads none
 * of its pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Color } from "@sdxc/color";
import { isFailure } from "@sdxc/result";

/**
 * A CSS color for each name a drawing uses.
 *
 * @template Name - The color names
 */
export type Palette<Name extends string = string> = Readonly<Record<Name, string>>;

/**
 * The type of a variant of a palette: any of its names, and only its names. What a variant leaves
 * out keeps the original's color.
 *
 * @template Original - The palette, usually as `typeof palette`
 * @example let red: PaletteOf<typeof normal> = { body: "#e8603c" };
 */
export type PaletteOf<Original extends Palette> = Readonly<
	Partial<Record<Extract<keyof Original, string>, string>>
>;

/** Every palette of a drawing: `default` colors every name, the others only what they change. */
export type Palettes = Readonly<Record<string, Readonly<Record<string, string>>>>;

/** The most names a palette holds: each pixel is one byte, and 0 is the transparent one. */
export const MAX_COLORS = 255;

/** Names JavaScript moves ahead of the others in an object, which would renumber the colors. */
const NUMERIC_NAME = /^(?:0|[1-9]\d*)$/;

/** The hex colors read here; every other notation goes through the CSS parser. */
const HEX = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;

/** Four bytes and the one number that writes them at once, whatever the machine's byte order. */
const BYTES = new Uint8Array(4);
const WORD = new Uint32Array(BYTES.buffer);

/** The palettes a drawing was made with, checked once and shared by every copy of it. */
export interface PaletteBook {
	palettes: Palettes;
	/** The color names in their order; a name's number is its place here plus one. */
	names: ReadonlyArray<string>;
	numbers: ReadonlyMap<string, number>;
	/** Each look already worked out, by the name of its palette or by the object of its changes. */
	looks: Map<string, Look>;
	changed: WeakMap<Readonly<Record<string, string>>, Look>;
	/** The number of each character code in rows of text, by the keys that name them. */
	codes: WeakMap<object, Int16Array>;
}

/** The colors a bitmap shows right now. */
export interface Look {
	book: PaletteBook;
	/** Every name with its color, in the order of the book. */
	colors: Readonly<Record<string, string>>;
	/** The RGBA of each number as one word; number 0 and the unused ones are transparent. */
	words: Uint32Array;
}

/** Each `palettes` object already read, since a game makes hundreds of drawings with a few. */
const LOOKS = new WeakMap<Palettes, Look>();

/** The RGBA bytes of a CSS color. Throws a `RangeError` naming the text of any other string. */
export function rgbaOf(text: string): [red: number, green: number, blue: number, alpha: number] {
	if (HEX.test(text)) {
		let digits = text.slice(1);
		if (digits.length <= 4) digits = Array.from(digits, (digit) => digit + digit).join("");
		let value = Number.parseInt(digits.padEnd(8, "f"), 16);
		return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
	}
	let parsed = Color.parse(text);
	if (isFailure(parsed)) throw new RangeError(`Not a CSS color: ${text}`, { cause: parsed.error });
	let { alpha, b, g, r } = parsed.data.toGamut().toRgb();
	let byte = (channel: number) => Math.min(255, Math.max(0, Math.round(channel * 255)));
	return [byte(r), byte(g), byte(b), byte(alpha)];
}

/** Writes RGBA bytes as hex, with the alpha only when the color lets something through. */
export function hexOf(rgba: ReadonlyArray<number>): string {
	let parts = rgba[3] === 255 ? rgba.slice(0, 3) : rgba;
	return `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

/** The look of a full set of colors. */
function lookOf(book: PaletteBook, colors: Readonly<Record<string, string>>): Look {
	let words = new Uint32Array(MAX_COLORS + 1);
	for (let [index, name] of book.names.entries()) {
		BYTES.set(rgbaOf(colors[name] as string));
		words[index + 1] = WORD[0] as number;
	}
	return { book, colors: Object.freeze(colors), words };
}

/**
 * Reads the palettes of a drawing, dressed in `default`. A set is read once per object, so keep it
 * unchanged afterwards. Throws a `RangeError` for a set no bitmap can use.
 */
export function readPalettes(palettes: Palettes): Look {
	let known = LOOKS.get(palettes);
	if (known) return known;
	if (!Object.hasOwn(palettes, "default")) throw new RangeError("palettes needs a default one");
	let names = Object.keys(palettes["default"] as object);
	if (names.length > MAX_COLORS)
		throw new RangeError(`A palette holds up to ${MAX_COLORS} colors, got ${names.length}`);
	for (let name of names) {
		if (NUMERIC_NAME.test(name)) throw new RangeError(`A color cannot be named ${name}`);
	}
	let book: PaletteBook = {
		palettes: Object.freeze(
			Object.fromEntries(
				Object.entries(palettes).map(([name, colors]) => [name, Object.freeze({ ...colors })]),
			),
		),
		names,
		numbers: new Map(names.map((name, index) => [name, index + 1])),
		looks: new Map(),
		changed: new WeakMap(),
		codes: new WeakMap(),
	};
	for (let name of Object.keys(palettes)) {
		if (name !== "default") wear(book, name);
	}
	let look = wear(book, "default");
	LOOKS.set(palettes, look);
	return look;
}

/**
 * The look of a palette by its name, or of colors given on the spot, each completed from `default`.
 * Each is worked out once, so the frames of a figure change color together for the price of one.
 * Throws a `RangeError` for a palette or a color name the book does not have.
 */
export function wear(book: PaletteBook, palette: string | Readonly<Record<string, string>>): Look {
	let known = typeof palette === "string" ? book.looks.get(palette) : book.changed.get(palette);
	if (known) return known;
	if (typeof palette === "string" && !Object.hasOwn(book.palettes, palette))
		throw new RangeError(`There is no palette named ${palette}`);
	let changes = (typeof palette === "string" ? book.palettes[palette] : palette) ?? {};
	for (let name of Object.keys(changes)) {
		if (!book.numbers.has(name)) throw new RangeError(`There is no color named ${name}`);
	}
	let look = lookOf(book, { ...book.palettes["default"], ...changes });
	if (typeof palette === "string") book.looks.set(palette, look);
	else book.changed.set(palette, look);
	return look;
}

/**
 * The number each character code draws, -1 for one that names nothing. Dots and spaces are empty,
 * unless a key says otherwise.
 */
export function codesOf(book: PaletteBook, keys?: Readonly<Record<string, string>>): Int16Array {
	let owner = keys ?? book;
	let known = book.codes.get(owner);
	if (known) return known;
	let entries: [string, number][] = [
		[".", 0],
		[" ", 0],
	];
	for (let [key, name] of keys ? Object.entries(keys) : book.names.map((one) => [one, one])) {
		let number = book.numbers.get(name as string);
		if (number === undefined) throw new RangeError(`There is no color named ${name}`);
		if ((key as string).length === 1) entries.push([key as string, number]);
		else if (keys) throw new RangeError(`A key is one character, got ${key}`);
	}
	let codes = new Int16Array(Math.max(...entries.map(([key]) => key.charCodeAt(0))) + 1).fill(-1);
	for (let [key, number] of entries) codes[key.charCodeAt(0)] = number;
	book.codes.set(owner, codes);
	return codes;
}

/** The same names with each color passed through `change`, as RGBA bytes. */
export function repaint(
	look: Look,
	change: (rgba: [number, number, number, number]) => ReadonlyArray<number>,
): Look {
	let entries = Object.entries(look.colors).map(([name, color]) => [
		name,
		hexOf(change(rgbaOf(color))),
	]);
	return lookOf(look.book, Object.fromEntries(entries) as Record<string, string>);
}

/**
 * The palettes to store for a look. A bitmap wearing something other than `default` stores what
 * it wears as `default`, and the others in full, so each still reads as the same colors.
 */
export function storedPalettes({ book, colors }: Look): Palettes {
	let original = book.palettes["default"] as Readonly<Record<string, string>>;
	if (book.names.every((name) => original[name] === colors[name])) return book.palettes;
	return Object.fromEntries(
		Object.entries(book.palettes).map(([name, changes]) => [
			name,
			name === "default" ? colors : { ...original, ...changes },
		]),
	);
}
