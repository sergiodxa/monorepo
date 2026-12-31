/**
 * Pixel art as a grid of palette colors: exact drawing with hard edges, transformations that keep
 * every pixel whole, and ways in and out through JSON, text and `@sdxc/image` pixels.
 * Drawing changes the bitmap and answers it; a transformation answers a new one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Image } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { Look, Palette, Palettes } from "./palette.js";
import type { Expectations, PixelArtError, Point, StoredFrame } from "./stored.js";

import {
	codesOf,
	hexOf,
	MAX_COLORS,
	readPalettes,
	repaint,
	rgbaOf,
	storedPalettes,
	wear,
} from "./palette.js";
import { BitmapParts } from "./parts.js";
import {
	DEFAULT_MAX_PIXELS,
	invalid,
	isRecord,
	isSize,
	readCollection,
	readFrame,
	readPixels,
	VERSION,
	writePixels,
} from "./stored.js";

export type { Palette, PaletteOf } from "./palette.js";
export { PixelArtError } from "./stored.js";

/** Alpha an imported pixel needs to be drawn at all; under it, it is transparent. */
const SOLID_ALPHA = 128;

/** The pixels next to one by a side, then the ones that touch it only by a corner. */
const SIDES = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
] as const;
const CORNERS = [
	[1, 1],
	[-1, 1],
	[1, -1],
	[-1, -1],
] as const;

/** A rectangle of a bitmap and where it goes in a target, as places in the pixels of each. */
interface Overlap {
	from: number;
	to: number;
	/** How many pixels a row of the bitmap has. */
	stride: number;
	/** The size of the rectangle, 0 or less when nothing falls inside. */
	columns: number;
	rows: number;
}

/**
 * Writes the color of each number of a rectangle, leaving what was there under a 0. It is one
 * plain loop with everything as arguments, which engines turn into their fastest code.
 */
function writeColors(
	target: Uint32Array,
	width: number,
	source: Uint16Array,
	words: Uint32Array,
	{ columns, from, rows, stride, to }: Overlap,
): void {
	for (let row = 0; row < rows; row++) {
		let read = from + row * stride;
		let write = to + row * width;
		for (let column = 0; column < columns; column++) {
			let number = source[read + column] as number;
			if (number !== 0) target[write + column] = words[number] as number;
		}
	}
}

/** The order a pattern of four by four pixels takes its second color in, as shares of the whole. */
const THRESHOLDS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
	(order) => (order + 0.5) / 16,
);

/** How much two colors far apart count against mixing them. */
const COARSE = 0.25;

/** How many of the nearest colors are tried together. */
const MIXED = 8;

/** The numbers a color of an image is drawn with: one, or two and how much of the second. */
interface Mix {
	main: number;
	other: number;
	/** From 0, all of the first, to 1, all of the second. */
	share: number;
}

/** What a transparent pixel is drawn with. */
const CLEAR: Mix = { main: 0, other: 0, share: 0 };

/** The palettes of the colors an image has, by order of appearance, or `null` for too many. */
function ownPalettes(words: Uint32Array, data: Uint8ClampedArray): { default: Palette } | null {
	let seen = new Set<number>();
	let palette: Record<string, string> = {};
	for (let index = 0; index < words.length; index++) {
		let word = words[index] as number;
		if (seen.has(word) || data[index * 4 + 3] === 0) continue;
		if (seen.size === MAX_COLORS) return null;
		seen.add(word);
		let hex = hexOf(Array.from(data.subarray(index * 4, index * 4 + 4)));
		palette[hex] = hex;
	}
	return { default: palette };
}

/** How far two colors are. */
function distanceOf(one: ArrayLike<number>, other: ArrayLike<number>): number {
	let sum = 0;
	for (let part = 0; part < 3; part++)
		sum += ((one[part] as number) - (other[part] as number)) ** 2;
	return sum;
}

/**
 * What draws a color of an image: the nearest tone, or the two that come closest to it together.
 * Tones far apart make a coarse pattern, so they have to win by more.
 */
function mixOf(
	pixel: ArrayLike<number>,
	tones: ReadonlyArray<ReadonlyArray<number>>,
	dither: boolean,
): Mix {
	let near = tones
		.map((tone, index) => ({ tone, number: index + 1, far: distanceOf(pixel, tone) }))
		.sort((one, other) => one.far - other.far)
		.slice(0, dither ? MIXED : 1);
	let nearest = near[0];
	if (nearest === undefined) return CLEAR;
	let best: Mix = { main: nearest.number, other: nearest.number, share: 0 };
	let cost = nearest.far;
	for (let [index, one] of near.entries()) {
		for (let two of near.slice(index + 1)) {
			let apart = distanceOf(one.tone, two.tone);
			if (apart === 0) continue;
			let along = 0;
			for (let part = 0; part < 3; part++) {
				let from = one.tone[part] as number;
				along += ((pixel[part] as number) - from) * ((two.tone[part] as number) - from);
			}
			let share = Math.min(1, Math.max(0, along / apart));
			let mixed = one.tone.map((from, part) => from + ((two.tone[part] as number) - from) * share);
			let total = distanceOf(pixel, mixed) + apart * COARSE * share * (1 - share);
			if (total >= cost) continue;
			cost = total;
			best = { main: one.number, other: two.number, share };
		}
	}
	return best;
}

/** Builds a bitmap from finished parts. */
function assemble<Color extends string, Name extends string>(
	parts: BitmapParts,
): Bitmap<Color, Name> {
	return new Bitmap(parts as unknown as Bitmap.Options<Color, Name>);
}

/** Checks a width or height, which has to hold at least one whole pixel. */
function checkSize(width: number, height: number): void {
	if (isSize(width) && isSize(height)) return;
	throw new RangeError(`width and height must be whole and over 0, got ${width}×${height}`);
}

/** Checks that a point names one pixel, inside the bitmap or outside. */
function checkPixel(x: number, y: number): void {
	if (Number.isInteger(x) && Number.isInteger(y)) return;
	throw new RangeError(`A pixel is at a whole x and y, got ${x}, ${y}`);
}

/**
 * Which pixel of a side goes at each place of the stretched one: the edges as they are, and what is
 * between them over and over.
 */
function stretchSide(
	name: string,
	from: number,
	to: number,
	start: number,
	end: number,
): Uint32Array {
	if (![start, end].every((edge) => Number.isSafeInteger(edge) && edge >= 0))
		throw new RangeError(`edges must be whole numbers from 0, got ${start} and ${end}`);
	if (start + end >= from)
		throw new RangeError(`Edges of ${start} and ${end} leave no middle in a ${name} of ${from}`);
	if (start + end > to)
		throw new RangeError(`Edges of ${start} and ${end} do not fit in a ${name} of ${to}`);
	return Uint32Array.from({ length: to }, (_, at) => {
		if (at < start) return at;
		return at >= to - end ? from - to + at : start + ((at - start) % (from - start - end));
	});
}

/** Where a point of a side goes when it is stretched: with its edge, or at its share of the middle. */
function moveAlong(at: number, from: number, to: number, start: number, end: number): number {
	if (at <= start) return at;
	if (at >= from - end) return at + to - from;
	return start + ((at - start) * (to - start - end)) / (from - start - end);
}

/** The nearest whole pixel of each coordinate. Throws a `RangeError` for one that is no number. */
function wholes(...values: number[]): number[] {
	if (values.every(Number.isFinite)) return values.map(Math.round);
	throw new RangeError(`Coordinates and sizes must be finite, got ${values.join(", ")}`);
}

/** The pixels of an image as one number each, over the same memory when it is aligned. */
function wordsOf(data: Uint8ClampedArray): Uint32Array {
	let bytes = data.byteOffset % 4 === 0 ? data : new Uint8ClampedArray(data);
	return new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.length >> 2);
}

/**
 * A picture of up to 65,535 named colors, two bytes for each pixel.
 *
 * @template Color - The color names of its palette
 * @template Name - The names of its palettes, `default` among them
 * @example new Bitmap({ width: 16, height: 16, palettes: { default: { body: "#86b43c" } } }).rect(2, 2, 12, 12, "body")
 */
export class Bitmap<Color extends string = string, Name extends string = string> {
	readonly width: number;
	readonly height: number;
	/**
	 * The point that goes where the drawing is put, such as the one between the feet of a figure.
	 * Every transformation keeps it over the same part of the drawing.
	 */
	readonly anchor: Readonly<Point>;
	#look: Look;
	/** Two bytes for each pixel whatever its palette: engines run a loop over one kind of memory much faster. */
	#pixels: Uint16Array;

	/**
	 * A transparent bitmap. Throws a `RangeError` for a size, a color or a palette it cannot use.
	 *
	 * @param options - Its size, its palettes and, when it has one, its anchor
	 */
	constructor(options: Bitmap.Options<Color, Name>) {
		let parts = options as unknown;
		if (parts instanceof BitmapParts) {
			this.width = parts.width;
			this.height = parts.height;
			this.anchor = Object.freeze(parts.anchor);
			this.#look = parts.look;
			this.#pixels = parts.pixels;
			return;
		}
		let { anchor = { x: 0, y: 0 }, height, palettes, width } = options;
		checkSize(width, height);
		if (!Number.isFinite(anchor.x) || !Number.isFinite(anchor.y))
			throw new RangeError(`anchor must have a finite x and y, got ${anchor.x}, ${anchor.y}`);
		this.width = width;
		this.height = height;
		this.anchor = Object.freeze({ x: anchor.x, y: anchor.y });
		this.#look = readPalettes(palettes as unknown as Palettes);
		this.#pixels = new Uint16Array(width * height);
	}

	/**
	 * Draws an image with the nearest colors of `default`. Edges come out hard: a pixel under half
	 * opacity is transparent and any other takes its color whole.
	 *
	 * Without palettes it keeps every color the image has, opacity included, named by its hex.
	 *
	 * @param image - Pixels from a codec, a canvas or `ImageData`
	 * @param options.dither - Mixes two colors in a pattern where the image has one between them
	 * @returns A failure for an image whose size and bytes do not match, or with too many colors
	 * @example Bitmap.from(image, { palettes: { default: { ink: "#1c1830", paper: "#f0e8d0" } }, dither: true })
	 */
	static from<Color extends string, Name extends string = "default">(
		image: Image,
		options: Omit<Bitmap.Options<Color, Name>, "width" | "height"> & { dither?: boolean },
	): Result<Bitmap<Color, Name>, PixelArtError>;
	static from(
		image: Image,
		options?: { anchor?: Point },
	): Result<Bitmap<string, "default">, PixelArtError>;
	static from(
		image: Image,
		options: Partial<Bitmap.Options> & { dither?: boolean } = {},
	): Result<Bitmap, PixelArtError> {
		let { data, height, width } = image;
		if (!isSize(width) || !isSize(height))
			return invalid(`An image needs a whole width and height over 0, got ${width}×${height}`);
		if (data.length !== width * height * 4)
			return invalid(
				`An image of ${width}×${height} has ${width * height * 4} bytes, got ${data.length}`,
			);
		let words = wordsOf(data);
		let { palettes = ownPalettes(words, data) } = options;
		if (palettes === null)
			return invalid(
				`The image has over ${MAX_COLORS} colors; reduce them first, or give it palettes`,
			);
		let bitmap = new Bitmap({ ...options, palettes, width, height });
		let { book, colors } = bitmap.#look;
		if (options.palettes === undefined) {
			let numbers = new Map(
				Array.from(bitmap.#look.words, (word, number) => [word, number] as const),
			);
			for (let index = 0; index < words.length; index++)
				bitmap.#pixels[index] = numbers.get(words[index] as number) ?? 0;
			return success(bitmap);
		}
		let tones = book.names.map((name) => rgbaOf(colors[name] as string));
		let known = new Map<number, Mix>();
		for (let index = 0; index < words.length; index++) {
			let word = words[index] as number;
			let mix = known.get(word);
			if (mix === undefined) {
				let pixel = data.subarray(index * 4, index * 4 + 4);
				mix = CLEAR;
				if ((pixel[3] as number) >= SOLID_ALPHA) mix = mixOf(pixel, tones, options.dither === true);
				known.set(word, mix);
			}
			let step = ((index % width) & 3) + (Math.floor(index / width) & 3) * 4;
			bitmap.#pixels[index] = (THRESHOLDS[step] as number) < mix.share ? mix.other : mix.main;
		}
		return success(bitmap);
	}

	/**
	 * Reads rows of text, one character for each pixel, where a dot or a space is transparent. A
	 * character is a color name, or stands for one in `options.keys`. Throws a `RangeError` for rows
	 * of different lengths and for a character without a color.
	 *
	 * `keys` is read once and frozen, so drawings that share one are read faster.
	 *
	 * @example Bitmap.parse([".g.", "ggg"], { palettes: { default: { body: "#86b43c" } }, keys: { g: "body" } })
	 */
	static parse<Color extends string, Name extends string = "default">(
		rows: ReadonlyArray<string>,
		options: Omit<Bitmap.Options<Color, Name>, "width" | "height"> & {
			keys?: Readonly<Record<string, NoInfer<Color>>>;
		},
	): Bitmap<Color, Name> {
		let width = rows[0]?.length ?? 0;
		let height = rows.length;
		let { keys } = options;
		let bitmap = new Bitmap<Color, Name>({ ...options, width, height } as Bitmap.Options<
			Color,
			Name
		>);
		let codes = codesOf(bitmap.#look.book, keys);
		let pixels = bitmap.#pixels;
		let at = 0;
		for (let y = 0; y < height; y++) {
			let row = rows[y] as string;
			if (row.length !== width)
				throw new RangeError(`Row ${y} has ${row.length} of ${width} pixels`);
			for (let x = 0; x < width; x++) {
				let number = codes[row.charCodeAt(x)] ?? -1;
				if (number < 0) throw new RangeError(`There is no color for ${row[x]} in row ${y}`);
				pixels[at++] = number;
			}
		}
		return bitmap;
	}

	/**
	 * Reads what `toJSON` wrote, as `JSON.parse` or `response.json()` gives it. The colors and
	 * palettes asked for are checked in the file, and become the types of the bitmap.
	 *
	 * @example let slime = Bitmap.fromJSON(await response.json(), { palettes: ["red"] });
	 */
	static fromJSON<const Color extends string = string, const Name extends string = string>(
		json: unknown,
		options: Bitmap.Expected<Color, Name> = {},
	): Result<Bitmap<Color, Name | "default">, PixelArtError> {
		let fields = readFrame(json, options as Expectations);
		if (isFailure(fields)) return fields;
		let stored = isRecord(json) ? json["pixels"] : undefined;
		let pixels = readPixels("pixels", stored, fields.data);
		if (isFailure(pixels)) return pixels;
		let { anchor, height, look, width } = fields.data;
		return success(assemble(new BitmapParts(width, height, anchor, look, pixels.data)));
	}

	/**
	 * Reads many bitmaps from one file, which is what `JSON.stringify({ slime, bat })` writes. One
	 * that cannot be read fails the whole collection, and the error names it.
	 *
	 * @example let art = Bitmap.fromCollection(json, { names: ["slime", "bat"] });
	 */
	static fromCollection<const Item extends string = string>(
		json: unknown,
		options: Bitmap.Collection<Item> = {},
	): Result<Record<Item, Bitmap>, PixelArtError> {
		let { maxPixels = DEFAULT_MAX_PIXELS, names = [] } = options;
		return readCollection(json, names, maxPixels, (stored, left) =>
			Bitmap.fromJSON(stored, { maxPixels: left }),
		);
	}

	/**
	 * Puts many bitmaps in one image, each with its own colors and by its anchor. The last one wins
	 * where two meet, and what falls outside is left out.
	 *
	 * @example Bitmap.compose({ width: 32, height: 32 }, [{ bitmap: hero, x: 16, y: 30 }, { bitmap: hat, x: 16, y: 8 }])
	 */
	static compose(
		size: { width: number; height: number },
		pieces: Iterable<Bitmap.Piece>,
	): Bitmap.Pixels {
		let { height, width } = size;
		checkSize(width, height);
		let data = new Uint8ClampedArray(width * height * 4);
		let target = new Uint32Array(data.buffer);
		for (let { bitmap, x, y } of pieces) {
			writeColors(
				target,
				width,
				bitmap.#pixels,
				bitmap.#look.words,
				bitmap.#overlap(width, height, x, y),
			);
		}
		return { width, height, data };
	}

	/** The color of every name as the bitmap wears them now. */
	get colors(): Palette<Color> {
		return this.#look.colors as Palette<Color>;
	}

	/** The palettes it was made with, whichever one it wears. */
	get palettes(): Bitmap.PaletteSet<Color, Name> {
		return this.#look.book.palettes as unknown as Bitmap.PaletteSet<Color, Name>;
	}

	/** How many pixels it has, the empty ones included. */
	get pixelCount(): number {
		return this.#pixels.length;
	}
	/** Whether nothing is drawn on it. */
	get isEmpty(): boolean {
		return this.#pixels.every((number) => number === 0);
	}

	/**
	 * The color name at a pixel, or `null` where it is transparent or outside. Throws a
	 * `RangeError` for a part of a pixel.
	 */
	get(x: number, y: number): Color | null {
		checkPixel(x, y);
		if (!this.#holds(x, y)) return null;
		let number = this.#pixels[y * this.width + x] as number;
		return number === 0 ? null : (this.#look.book.names[number - 1] as Color);
	}

	/**
	 * Draws one pixel. Outside the bitmap it draws nothing, as every drawing method. Throws a
	 * `RangeError` for a part of a pixel.
	 */
	set(x: number, y: number, color: Color | null): this {
		let number = this.#ink(color);
		checkPixel(x, y);
		if (this.#holds(x, y)) this.#pixels[y * this.width + x] = number;
		return this;
	}

	/**
	 * Fills a rectangle from its upper left pixel. `null` clears it. Shapes go to the nearest whole
	 * pixels, so their corners can be worked out with decimals.
	 */
	rect(x: number, y: number, width: number, height: number, color: Color | null): this {
		let number = this.#ink(color);
		let [left, top] = wholes(x, y) as [number, number];
		if (Number.isNaN(width + height))
			throw new RangeError(`A rectangle needs a width and a height, got ${width}×${height}`);
		let right = left + Math.round(width);
		let bottom = top + Math.round(height);
		for (let row = Math.max(0, top); row < Math.min(bottom, this.height); row++)
			this.#span(row, left, right, number);
		return this;
	}

	/** Fills the ellipse that touches the four sides of a rectangle. */
	ellipse(x: number, y: number, width: number, height: number, color: Color | null): this {
		let number = this.#ink(color);
		let [left, top, wide, tall] = wholes(x, y, width, height) as [number, number, number, number];
		for (let row = Math.max(0, -top); row < Math.min(tall, this.height - top); row++) {
			let off = (row + 0.5 - tall / 2) / (tall / 2);
			let half = (wide / 2) * Math.sqrt(1 - off * off);
			let first = Math.ceil(wide / 2 - half - 0.5);
			this.#span(top + row, left + first, left + wide - first, number);
		}
		return this;
	}

	/** Draws a line of one pixel, both ends included. */
	line(x1: number, y1: number, x2: number, y2: number, color: Color | null): this {
		let number = this.#ink(color);
		let [x, y, endX, endY] = wholes(x1, y1, x2, y2) as [number, number, number, number];
		let across = Math.abs(endX - x);
		let down = -Math.abs(endY - y);
		let error = across + down;
		while (true) {
			if (this.#holds(x, y)) this.#pixels[y * this.width + x] = number;
			if (x === endX && y === endY) return this;
			let twice = error * 2;
			if (twice >= down) {
				error += down;
				x += Math.sign(endX - x);
			}
			if (twice <= across) {
				error += across;
				y += Math.sign(endY - y);
			}
		}
	}

	/** Fills the shape between corners, the pixels of its corners and sides included. */
	polygon(corners: ReadonlyArray<readonly [x: number, y: number]>, color: Color | null): this {
		let number = this.#ink(color);
		let points = corners.map(([x, y]) => wholes(x, y) as [number, number]);
		let sides = points.map((from, index) => [from, points[(index + 1) % points.length]!] as const);
		for (let y = 0; y < this.height; y++) {
			let crossings = sides
				.filter(([[, y1], [, y2]]) => y1 <= y !== y2 <= y)
				.map(([[x1, y1], [x2, y2]]) => x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
				.sort((a, b) => a - b);
			for (let index = 0; index + 1 < crossings.length; index += 2) {
				let from = Math.ceil(crossings[index] as number);
				let to = Math.floor(crossings[index + 1] as number);
				this.#span(y, from, to + 1, number);
			}
		}
		for (let [[x1, y1], [x2, y2]] of sides) this.line(x1, y1, x2, y2, color);
		return this;
	}

	/**
	 * Paints the pixel and every one of its color joined to it by a side, as a bucket does. Throws
	 * a `RangeError` for a part of a pixel.
	 */
	fill(x: number, y: number, color: Color | null): this {
		let number = this.#ink(color);
		checkPixel(x, y);
		if (!this.#holds(x, y)) return this;
		let { height, width } = this;
		let pixels = this.#pixels;
		let start = y * width + x;
		let old = pixels[start] as number;
		if (old === number) return this;
		pixels[start] = number;
		let waiting = [start];
		for (let at = waiting.pop(); at !== undefined; at = waiting.pop()) {
			let column = at % width;
			let near = [
				column > 0 ? at - 1 : -1,
				column < width - 1 ? at + 1 : -1,
				at - width,
				at + width < width * height ? at + width : -1,
			];
			for (let next of near) {
				if (next < 0 || pixels[next] !== old) continue;
				pixels[next] = number;
				waiting.push(next);
			}
		}
		return this;
	}

	/**
	 * Asks for the color of every pixel, row by row: a name paints it, `null` clears it and
	 * `undefined` leaves it. It suits grain, bevels and dithering.
	 *
	 * @example bitmap.paint((x, y, color) => (color === "stone" && (x + y) % 2 === 0 ? "moss" : undefined))
	 */
	paint(rule: (x: number, y: number, color: Color | null) => Color | null | undefined): this {
		this.#checkOpen();
		for (let y = 0; y < this.height; y++) {
			for (let x = 0; x < this.width; x++) {
				let color = rule(x, y, this.get(x, y));
				if (color !== undefined) this.#pixels[y * this.width + x] = this.#number(color);
			}
		}
		return this;
	}

	/**
	 * Draws another bitmap with its anchor at a point, its colors matched by name. Where it is
	 * transparent, what was there stays. Bitmaps of different palettes go together with `compose`.
	 */
	stamp<Stamped extends Color>(bitmap: Bitmap<Stamped, any>, x: number, y: number): this {
		this.#checkOpen();
		let { names } = bitmap.#look.book;
		let numbers = new Uint16Array(names.length + 1);
		let used = new Set(bitmap.#pixels);
		for (let [index, name] of names.entries()) {
			if (used.has(index + 1)) numbers[index + 1] = this.#number(name as Color);
		}
		let source = bitmap === (this as unknown) ? this.#pixels.slice() : bitmap.#pixels;
		let pixels = this.#pixels;
		let area = bitmap.#overlap(this.width, this.height, x, y);
		for (let row = 0; row < area.rows; row++) {
			let from = area.from + row * area.stride;
			let to = area.to + row * this.width;
			for (let index = 0; index < area.columns; index++) {
				let number = source[from + index] as number;
				if (number !== 0) pixels[to + index] = numbers[number] as number;
			}
		}
		return this;
	}

	/**
	 * Draws a line of one pixel around the drawing, in its empty pixels. A drawing that reaches a
	 * side needs `pad(1)` first to be closed there.
	 *
	 * @param options.corners - Also fills the pixels that touch the drawing by a corner
	 */
	outline(color: Color, { corners = false }: { corners?: boolean } = {}): this {
		let number = this.#ink(color);
		let near = corners ? [...SIDES, ...CORNERS] : SIDES;
		let { width } = this;
		let before = this.#pixels.slice();
		for (let [at, old] of before.entries()) {
			if (old !== 0) continue;
			let x = at % width;
			let y = (at - x) / width;
			let isEdge = near.some(
				([dx, dy]) => this.#holds(x + dx, y + dy) && before[at + dy * width + dx] !== 0,
			);
			if (isEdge) this.#pixels[at] = number;
		}
		return this;
	}

	/** A copy to draw on, which leaves this one as it is. */
	clone(): Bitmap<Color, Name> {
		return this.#dressed(this.#look);
	}

	/**
	 * The same drawing in one of its palettes, or in colors given on the spot. What a palette leaves
	 * out comes from `default`, whatever the bitmap wears now. Colors given on the spot are read once
	 * and frozen.
	 *
	 * @example slime.recolor("red")
	 * @example slime.recolor({ body: "#64a0ec" })
	 */
	recolor(
		palette: Name | "default" | Readonly<Partial<Record<Color, string>>>,
	): Bitmap<Color, Name> {
		return this.#dressed(
			wear(this.#look.book, palette as string | Readonly<Record<string, string>>),
		);
	}

	/**
	 * Every color moved toward a CSS color, for poison, ice or the night. `amount` goes from 0, the
	 * drawing as it is, to 1, that color alone.
	 */
	tint(color: string, amount = 0.5): Bitmap<Color, Name> {
		if (Number.isNaN(amount)) throw new RangeError("tint takes an amount from 0 to 1, got NaN");
		let share = Math.min(1, Math.max(0, amount));
		let toward = rgbaOf(color);
		return this.#dressed(
			repaint(this.#look, (rgba) =>
				rgba.map((part, index) =>
					index === 3 ? part : Math.round(part + ((toward[index] as number) - part) * share),
				),
			),
		);
	}

	/** The whole drawing in one CSS color, such as the white flash of a hit. */
	silhouette(color: string): Bitmap<Color, Name> {
		let flat = rgbaOf(color);
		return this.#dressed(repaint(this.#look, () => flat));
	}

	/** Mirrored from left to right. */
	flipX(): Bitmap<Color, Name> {
		let { anchor, height, width } = this;
		let point = { x: width - anchor.x, y: anchor.y };
		return this.#moved(width, height, point, (x, y) => y * width + width - 1 - x);
	}

	/** Mirrored from top to bottom. */
	flipY(): Bitmap<Color, Name> {
		let { anchor, height, width } = this;
		let point = { x: anchor.x, y: height - anchor.y };
		return this.#moved(width, height, point, (x, y) => (height - 1 - y) * width + x);
	}

	/** Turned clockwise by quarter turns, the only ones that keep every pixel whole. */
	rotate(degrees: 90 | 180 | 270): Bitmap<Color, Name> {
		let { anchor, height, width } = this;
		if (degrees === 180) return this.flipX().flipY();
		if (degrees === 90) {
			let point = { x: height - anchor.y, y: anchor.x };
			return this.#moved(height, width, point, (x, y) => (height - 1 - x) * width + y);
		}
		if (degrees !== 270)
			throw new RangeError(`rotate takes 90, 180 or 270, got ${String(degrees)}`);
		let point = { x: anchor.y, y: width - anchor.x };
		return this.#moved(height, width, point, (x, y) => x * width + width - 1 - y);
	}

	/** Each pixel as a square of `times` by `times`. Throws a `RangeError` for a part of a pixel. */
	scale(times: number): Bitmap<Color, Name> {
		if (!Number.isSafeInteger(times) || times < 1)
			throw new RangeError(`scale takes a whole number over 0, got ${times}`);
		let { anchor, height, width } = this;
		let wide = width * times;
		let pixels = new Uint16Array(wide * height * times);
		for (let y = 0; y < height; y++) {
			let start = y * times * wide;
			for (let x = 0; x < width; x++) {
				let number = this.#pixels[y * width + x] as number;
				if (number !== 0) pixels.fill(number, start + x * times, start + (x + 1) * times);
			}
			for (let copy = 1; copy < times; copy++)
				pixels.copyWithin(start + copy * wide, start, start + wide);
		}
		let point = { x: anchor.x * times, y: anchor.y * times };
		return assemble(new BitmapParts(wide, height * times, point, this.#look, pixels));
	}

	/** The part inside a rectangle; what the rectangle has outside the bitmap is transparent. */
	crop({ height, width, x, y }: Bitmap.Area): Bitmap<Color, Name> {
		checkSize(width, height);
		if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y))
			throw new RangeError(`crop starts at a whole pixel, got ${x}, ${y}`);
		let point = { x: this.anchor.x - x, y: this.anchor.y - y };
		let pixels = this.#cut({ x, y, width, height });
		return assemble(new BitmapParts(width, height, point, this.#look, pixels));
	}

	/** Without the empty rows and columns around it. An empty bitmap leaves one empty pixel. */
	trim(): Bitmap<Color, Name> {
		let { height, width } = this;
		let [left, top, right, bottom] = [width, height, -1, -1];
		for (let [index, number] of this.#pixels.entries()) {
			if (number === 0) continue;
			let x = index % width;
			let y = (index - x) / width;
			if (x < left) left = x;
			if (x > right) right = x;
			if (y < top) top = y;
			bottom = y;
		}
		if (bottom < 0) return this.crop({ x: 0, y: 0, width: 1, height: 1 });
		return this.crop({ x: left, y: top, width: right - left + 1, height: bottom - top + 1 });
	}

	/** With empty pixels added on every side, as an outline of a drawing that fills it needs. */
	pad(pixels: number): Bitmap<Color, Name> {
		return this.crop({
			x: -pixels,
			y: -pixels,
			width: this.width + pixels * 2,
			height: this.height + pixels * 2,
		});
	}

	/**
	 * Cut in pieces of one size, row by row: `tiles[row][column]`. Those past a side are filled with
	 * empty pixels. Each has its anchor in its own upper left corner, ready to go in a map.
	 *
	 * @param options.gap - Pixels between the tiles of a sheet, 0 unless told otherwise
	 * @param options.margin - Pixels around all of them, 0 unless told otherwise
	 * @example let [[leaves], [trunk]] = tree.tiles({ width: 16, height: 16 });
	 */
	tiles({ gap = 0, height, margin = 0, width }: Bitmap.Grid): Bitmap<Color, Name>[][] {
		checkSize(width, height);
		for (let [name, value] of [
			["gap", gap],
			["margin", margin],
		] as const)
			if (!Number.isSafeInteger(value) || value < 0)
				throw new RangeError(`${name} must be a whole number from 0, got ${value}`);
		let count = (side: number, size: number) =>
			Math.max(0, Math.ceil((side - margin * 2 + gap) / (size + gap)));
		let look = this.#look;
		return Array.from({ length: count(this.height, height) }, (_, row) =>
			Array.from({ length: count(this.width, width) }, (_, column) => {
				let x = margin + column * (width + gap);
				let y = margin + row * (height + gap);
				let pixels = this.#cut({ x, y, width, height });
				return assemble(new BitmapParts(width, height, { x: 0, y: 0 }, look, pixels));
			}),
		);
	}

	/**
	 * A frame, a button or a speech bubble at another size: its corners stay as they are, its sides
	 * repeat along one way and its middle along both. `edges` is how many pixels of each side stay.
	 * Throws a `RangeError` for edges that leave no middle, or that do not fit in the new size.
	 *
	 * @example panel.stretch({ width: 120, height: 40, edges: 4 })
	 */
	stretch({ edges, height, width }: Bitmap.Stretch): Bitmap<Color, Name> {
		checkSize(width, height);
		let { bottom, left, right, top } =
			typeof edges === "number"
				? { top: edges, right: edges, bottom: edges, left: edges }
				: { top: 0, right: 0, bottom: 0, left: 0, ...edges };
		let columns = stretchSide("width", this.width, width, left, right);
		let rows = stretchSide("height", this.height, height, top, bottom);
		let point = {
			x: moveAlong(this.anchor.x, this.width, width, left, right),
			y: moveAlong(this.anchor.y, this.height, height, top, bottom),
		};
		return this.#moved(
			width,
			height,
			point,
			(x, y) => (rows[y] as number) * this.width + (columns[x] as number),
		);
	}

	/** Its pixels in the layout of `ImageData`, which any `@sdxc/image` codec encodes. */
	toImage(): Bitmap.Pixels {
		let pixels = this.#pixels;
		let { words } = this.#look;
		let data = new Uint8ClampedArray(pixels.length * 4);
		let target = new Uint32Array(data.buffer);
		for (let index = 0; index < pixels.length; index++)
			target[index] = words[pixels[index] as number] as number;
		return { width: this.width, height: this.height, data };
	}

	/**
	 * What `JSON.stringify` stores: the finished pixels and every palette. A bitmap that wears other
	 * colors than `default` stores them as `default`, so it reads back as it looks.
	 */
	toJSON(): Bitmap.JSON {
		return {
			version: VERSION,
			width: this.width,
			height: this.height,
			anchor: { ...this.anchor },
			colors: this.#look.book.names,
			palettes: storedPalettes(this.#look),
			pixels: writePixels(this.#pixels, this.#look.book.names.length),
		};
	}

	/** The number of a color, 0 for none. Throws a `RangeError` for a name the palette lacks. */
	#number(color: Color | null): number {
		if (color === null) return 0;
		let number = this.#look.book.numbers.get(color);
		if (number === undefined) throw new RangeError(`There is no color named ${color}`);
		return number;
	}

	/** The number to draw with a color, once the bitmap is known to take drawing. */
	#ink(color: Color | null): number {
		this.#checkOpen();
		return this.#number(color);
	}

	/** Throws a `TypeError` for a frozen bitmap, as writing on any frozen object does. */
	#checkOpen(): void {
		if (Object.isFrozen(this))
			throw new TypeError("This bitmap is read-only; draw on a clone() of it");
	}

	/** Whether a pixel is inside. */
	#holds(x: number, y: number): boolean {
		return x >= 0 && y >= 0 && x < this.width && y < this.height;
	}

	/** Paints part of a row, up to `right` without it. */
	#span(y: number, left: number, right: number, number: number): void {
		if (y < 0 || y >= this.height) return;
		let from = Math.max(0, left);
		let to = Math.min(this.width, right);
		if (from < to) this.#pixels.fill(number, y * this.width + from, y * this.width + to);
	}

	/** The part of the bitmap that falls inside a target once its anchor is at `x, y`. */
	#overlap(width: number, height: number, x: number, y: number): Overlap {
		let [left, top] = wholes(x - this.anchor.x, y - this.anchor.y) as [number, number];
		let column = Math.max(0, -left);
		let row = Math.max(0, -top);
		return {
			from: row * this.width + column,
			to: (top + row) * width + left + column,
			stride: this.width,
			columns: Math.min(this.width, width - left) - column,
			rows: Math.min(this.height, height - top) - row,
		};
	}

	/** The pixels inside a rectangle, empty where it leaves the bitmap. */
	#cut({ height, width, x, y }: Bitmap.Area): Uint16Array {
		let pixels = new Uint16Array(width * height);
		let left = Math.max(0, x);
		let right = Math.min(this.width, x + width);
		for (let row = Math.max(0, y); row < Math.min(this.height, y + height); row++) {
			if (left >= right) break;
			let line = this.#pixels.subarray(row * this.width + left, row * this.width + right);
			pixels.set(line, (row - y) * width + left - x);
		}
		return pixels;
	}

	/** The same pixels in other colors. */
	#dressed(look: Look): Bitmap<Color, Name> {
		let { anchor, height, width } = this;
		return assemble(new BitmapParts(width, height, { ...anchor }, look, this.#pixels.slice()));
	}

	/** Every pixel brought from the place `from` says. */
	#moved(
		width: number,
		height: number,
		anchor: Point,
		from: (x: number, y: number) => number,
	): Bitmap<Color, Name> {
		let pixels = new Uint16Array(width * height);
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) pixels[y * width + x] = this.#pixels[from(x, y)] as number;
		}
		return assemble(new BitmapParts(width, height, anchor, this.#look, pixels));
	}
}

/** The types {@link Bitmap} takes and answers. */
export namespace Bitmap {
	/**
	 * `default` with a color for every name, and any others with only the colors they change.
	 *
	 * @template Color - The color names
	 * @template Name - The names of the palettes
	 */
	export type PaletteSet<Color extends string, Name extends string> = {
		readonly default: Palette<Color>;
	} & { readonly [Key in Name]: Readonly<Partial<Record<NoInfer<Color>, string>>> };

	/** What a new bitmap needs. */
	export interface Options<Color extends string = string, Name extends string = string> {
		width: number;
		height: number;
		/** Read once and frozen, so a later change to it throws. */
		palettes: PaletteSet<Color, Name>;
		/** @default { x: 0, y: 0 } */
		anchor?: Point;
	}

	/** What `fromJSON` checks in a file. */
	export interface Expected<Color extends string = string, Name extends string = string> {
		/** Color names the file must have. */
		colors?: ReadonlyArray<Color>;
		/** Palettes the file must have. */
		palettes?: ReadonlyArray<Name>;
		/**
		 * The most pixels to read, checked before taking memory for them.
		 *
		 * @default 16_777_216
		 */
		maxPixels?: number;
	}

	/** What `fromCollection` checks in a file. */
	export interface Collection<Item extends string = string> {
		/** Drawings the file must have. */
		names?: ReadonlyArray<Item>;
		/**
		 * The most pixels to read over the whole collection.
		 *
		 * @default 16_777_216
		 */
		maxPixels?: number;
	}

	/** A bitmap and where its anchor goes. */
	export interface Piece {
		bitmap: Bitmap<any, any>;
		x: number;
		y: number;
	}

	/** A rectangle in whole pixels. */
	export interface Area {
		x: number;
		y: number;
		width: number;
		height: number;
	}

	/** The size of the tiles a drawing is cut in, and the space a sheet leaves between them. */
	export interface Grid {
		width: number;
		height: number;
		/** @default 0 */
		gap?: number;
		/** @default 0 */
		margin?: number;
	}

	/** A new size and the edges that keep theirs: one number for all, or each side by its name. */
	export interface Stretch {
		width: number;
		height: number;
		edges: number | { top?: number; right?: number; bottom?: number; left?: number };
	}

	/** An `@sdxc/image` `Image` with memory of its own, which `new ImageData(…)` also takes. */
	export interface Pixels extends Image {
		data: Uint8ClampedArray<ArrayBuffer>;
	}

	/** A stored bitmap. */
	export interface JSON extends StoredFrame {
		/**
		 * Base64 of one byte for each pixel, row by row: 0 is transparent and any other is the place
		 * of its color in `colors`, counted from 1. With over 255 colors it is two bytes, the low one first.
		 */
		pixels: string;
	}
}
