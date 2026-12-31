/**
 * Many drawings in one image, which a page loads once and a canvas or a graphics card draws pieces
 * of. It chooses where each one goes and answers its region; storing or painting the image stays
 * with the caller.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "./bitmap.js";

/** How many widths are tried before keeping the one that wastes the least. */
const TRIES = 64;

/** Where the pixels of a drawing, or of several that look the same, are in the draft. */
interface Picture extends Bitmap.Area {
	bitmap: Bitmap;
}

/** A place for each picture and the size they take together. */
interface Layout {
	width: number;
	height: number;
	places: Map<Picture, { x: number; y: number }>;
}

/** Every drawing in one image as one number a pixel, before the ones that look the same are known. */
interface Draft {
	width: number;
	words: Int32Array;
}

/**
 * The pixels of an image as one number each, over the same memory. Signed ones stay whole numbers
 * in every engine, which makes comparing them several times faster.
 */
function wordsOf({ data }: Bitmap.Pixels): Int32Array {
	return new Int32Array(data.buffer, data.byteOffset, data.byteLength / 4);
}

/** A number that equal pictures share, so only the few that share it are compared whole. */
function digestOf({ width: across, words }: Draft, { height, width, x, y }: Picture): number {
	let digest = Math.imul(width, 31) + height;
	for (let row = 0; row < height; row++) {
		let start = (y + row) * across + x;
		for (let index = start; index < start + width; index++)
			digest = Math.imul(digest ^ (words[index] as number), 16_777_619);
	}
	return digest;
}

/** Whether two pictures have the same size and pixels. */
function isSame({ width: across, words }: Draft, one: Picture, other: Picture): boolean {
	if (one.width !== other.width || one.height !== other.height) return false;
	for (let row = 0; row < one.height; row++) {
		let from = (one.y + row) * across + one.x;
		let to = (other.y + row) * across + other.x;
		for (let index = 0; index < one.width; index++)
			if (words[from + index] !== words[to + index]) return false;
	}
	return true;
}

/** Paints every bitmap in one image, and says where each one is in it. */
function draft(bitmaps: Iterable<Bitmap>): { draft: Draft; pictures: Picture[] } {
	let pictures = Array.from(bitmaps, (bitmap): Picture => {
		return { bitmap, x: 0, y: 0, width: bitmap.width, height: bitmap.height };
	});
	let size = arrange(pictures, sizesOf(pictures, 0).narrowest, 0, (picture, x, y) => {
		picture.x = x;
		picture.y = y;
	});
	let pieces = pictures.map(({ bitmap, x, y }) => {
		return { bitmap, x: x + bitmap.anchor.x, y: y + bitmap.anchor.y };
	});
	return { draft: { width: size.width, words: wordsOf(Bitmap.compose(size, pieces)) }, pictures };
}

/**
 * Goes through pictures in rows no wider than a limit, in the order they come, and answers the size
 * they take. `place` hears where each one goes.
 */
function arrange(
	pictures: ReadonlyArray<Picture>,
	limit: number,
	gap: number,
	place?: (picture: Picture, x: number, y: number) => void,
): { width: number; height: number } {
	let x = 0;
	let y = 0;
	let row = 0;
	let widest = 0;
	for (let picture of pictures) {
		let { height, width } = picture;
		if (x + width > limit) {
			y += row + gap;
			x = 0;
			row = 0;
		}
		place?.(picture, x, y);
		if (x + width > widest) widest = x + width;
		if (height > row) row = height;
		x += width + gap;
	}
	return { width: widest, height: y + row };
}

/** The pixels pictures have, and the narrowest image to try: a square, or the widest of them. */
function sizesOf(
	pictures: ReadonlyArray<Picture>,
	gap: number,
): { drawn: number; narrowest: number } {
	let drawn = 0;
	let spaced = 0;
	let widest = 0;
	for (let { height, width } of pictures) {
		drawn += width * height;
		spaced += (width + gap) * (height + gap);
		widest = Math.max(widest, width);
	}
	return { drawn, narrowest: Math.max(widest, Math.ceil(Math.sqrt(spaced))) };
}

/**
 * The smallest layout found between a square and twice as wide. The narrower one wins a tie, and
 * one with no waste ends the search.
 */
function pack(pictures: ReadonlyArray<Picture>, gap: number): Layout {
	let sorted = [...pictures].sort((a, b) => b.height - a.height || b.width - a.width);
	let { drawn, narrowest } = sizesOf(sorted, gap);
	let step = Math.max(1, Math.ceil(narrowest / TRIES));
	let best = { limit: narrowest, area: Infinity };
	for (let limit = narrowest; limit <= narrowest * 2 && best.area > drawn; limit += step) {
		let { height, width } = arrange(sorted, limit, gap);
		if (width * height < best.area) best = { limit, area: width * height };
	}
	let places: Layout["places"] = new Map();
	let size = arrange(sorted, best.limit, gap, (picture, x, y) => places.set(picture, { x, y }));
	return { ...size, places };
}

/**
 * Bitmaps of any size and colors, and the frames of sprites, in one image. Those that look the same
 * share one place.
 *
 * @template Drawings - The drawings by name
 * @example let sheet = new Sheet({ wall, door, slime });
 */
export class Sheet<
	const Drawings extends Sheet.Drawings = Readonly<Record<string, Bitmap<any, any>>>,
> {
	readonly width: number;
	readonly height: number;
	#words: Int32Array;
	#drawings: ReadonlyMap<string, Sheet.Drawing>;
	#regions: ReadonlyMap<Bitmap, Sheet.Region>;

	/**
	 * Takes the drawings as they look now, so drawing on one afterwards leaves the sheet as it was.
	 * Throws a `RangeError` without a drawing and for a gap that is not a whole number.
	 */
	constructor(drawings: Drawings, { gap = 0 }: Sheet.Options = {}) {
		if (!Number.isSafeInteger(gap) || gap < 0)
			throw new RangeError(`gap must be a whole number from 0, got ${gap}`);
		this.#drawings = new Map(Object.entries(drawings));
		let bitmaps = new Set<Bitmap>();
		for (let drawing of this.#drawings.values()) {
			if (drawing instanceof Bitmap) bitmaps.add(drawing);
			else for (let [, frame] of drawing) bitmaps.add(frame);
		}
		if (bitmaps.size === 0) throw new RangeError("A sheet needs a drawing");
		let { draft: source, pictures } = draft(bitmaps);
		let alike = new Map<number, Picture[]>();
		let stored = pictures.map((picture) => {
			let digest = digestOf(source, picture);
			let known = alike.get(digest) ?? [];
			let same = known.find((other) => isSame(source, picture, other));
			if (same !== undefined) return same;
			known.push(picture);
			alike.set(digest, known);
			return picture;
		});
		let { height, places, width } = pack([...new Set(stored)], gap);
		this.width = width;
		this.height = height;
		this.#words = new Int32Array(width * height);
		for (let [picture, { x, y }] of places) {
			for (let row = 0; row < picture.height; row++) {
				let from = (picture.y + row) * source.width + picture.x;
				let line = source.words.subarray(from, from + picture.width);
				this.#words.set(line, (y + row) * width + x);
			}
		}
		this.#regions = new Map(
			pictures.map(({ bitmap }, index) => {
				let { x, y } = places.get(stored[index] as Picture) as { x: number; y: number };
				let { anchor, height, width } = bitmap;
				return [bitmap, Object.freeze({ x, y, width, height, anchor })];
			}),
		);
	}

	/**
	 * Where a drawing is in the image, by its name or by the bitmap itself. A frame of a sprite is
	 * found by its bitmap. Throws a `RangeError` for one the sheet does not have.
	 *
	 * @example sheet.region("wall")
	 * @example sheet.region(slime.frameAt("idle", now))
	 */
	region(drawing: Sheet.BitmapName<Drawings> | Bitmap<any, any>): Sheet.Region {
		if (drawing instanceof Bitmap) {
			let region = this.#regions.get(drawing);
			if (region === undefined) throw new RangeError("The sheet does not have that bitmap");
			return region;
		}
		let named = this.#drawings.get(drawing);
		if (named === undefined) throw new RangeError(`There is no drawing named ${drawing}`);
		if (named instanceof Bitmap) return this.region(named);
		throw new RangeError(`${drawing} is several drawings; ask for one by its bitmap`);
	}

	/** The whole image as RGBA, for an `@sdxc/image` codec, a canvas or a texture. */
	toImage(): Bitmap.Pixels {
		let data = new Uint8ClampedArray(this.#words.length * 4);
		new Int32Array(data.buffer).set(this.#words);
		return { width: this.width, height: this.height, data };
	}
}

/** The types of what a sheet takes and answers. */
export namespace Sheet {
	/** A bitmap, or everything a `Sprite`, an `Autotile` or a `Font` has. */
	export type Drawing = Bitmap<any, any> | Iterable<readonly [unknown, Bitmap<any, any>]>;

	/** What a sheet holds, by name. */
	export type Drawings = Readonly<Record<string, Drawing>>;

	/** The names that stand for one bitmap, which leaves out those of several. */
	export type BitmapName<Items extends Drawings> = {
		[Name in keyof Items]: Items[Name] extends Bitmap<any, any> ? Name : never;
	}[keyof Items] &
		string;

	/** How a sheet is put together. */
	export interface Options {
		/**
		 * Empty pixels between drawings, for a game that draws them at sizes that are not whole.
		 *
		 * @default 0
		 */
		gap?: number;
	}

	/** Where a drawing is in the image, with the anchor it has inside that place. */
	export interface Region extends Readonly<Bitmap.Area> {
		readonly anchor: Bitmap["anchor"];
	}
}
