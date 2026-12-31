/**
 * Letters as bitmaps, and the text they write: it measures a text, breaks it in lines that fit a box
 * and answers it as one more bitmap, to outline, recolor or put in a sheet like any drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { hasSameColors } from "./alike.js";
import { Bitmap } from "./bitmap.js";

/** The width of a space in a font that draws none, in pixels. */
const SPACE = 3;

/** A space that keeps the words beside it on one line. */
const FIXED_SPACE = "\u00a0";

/** What a cut text ends with, by the first a font can write. */
const ENDINGS = ["…", "...", ""];

/** Checks a size or a gap, which are whole pixels. */
function checkWhole(name: string, value: number, least: number): void {
	if (Number.isSafeInteger(value) && value >= least) return;
	throw new RangeError(`${name} must be a whole number from ${least}, got ${value}`);
}

/**
 * Pixel letters that write text.
 *
 * @template Color - The color names of its letters
 * @template Name - The names of their palettes
 * @example new Font({ H, o, l, a }).write("Hola")
 */
export class Font<Color extends string = string, Name extends string = string> {
	/** The height of a line, from the highest letter to the lowest. */
	readonly height: number;
	/** The pixels from the top of a line down to where its letters stand. */
	readonly baseline: number;
	#letters: ReadonlyMap<string, Bitmap<Color, Name>>;
	#missing: Bitmap<Color, Name> | undefined;
	#gap: number;
	#lineGap: number;

	/**
	 * Takes a bitmap for each letter, of any width. The anchor of each goes on the line where letters
	 * stand, so a `g` can hang under it. Letters are copied. Throws a `RangeError` without letters,
	 * for a key of several, and for letters whose palettes differ.
	 */
	constructor(
		letters: Readonly<Record<string, Bitmap<Color, Name>>>,
		{ gap = 1, lineGap = 1, missing }: Font.Options<Color, Name> = {},
	) {
		checkWhole("gap", gap, 0);
		checkWhole("lineGap", lineGap, 0);
		let entries = Object.entries(letters).map(
			([letter, bitmap]) => [letter.normalize(), bitmap] as const,
		);
		let first = entries[0]?.[1];
		if (first === undefined) throw new RangeError("A font needs a letter");
		let all = missing === undefined ? entries : [...entries, ["missing", missing] as const];
		let above = -Infinity;
		let below = -Infinity;
		for (let [letter, bitmap] of all) {
			if (bitmap !== missing && Array.from(letter).length !== 1)
				throw new RangeError(`A letter is one character, got ${letter}`);
			if (!hasSameColors(first, bitmap))
				throw new RangeError(`The letter ${letter} has other colors than the first`);
			above = Math.max(above, Math.round(bitmap.anchor.y));
			below = Math.max(below, bitmap.height - Math.round(bitmap.anchor.y));
		}
		this.baseline = above;
		this.height = above + below;
		this.#letters = new Map(entries.map(([letter, bitmap]) => [letter, bitmap.clone()]));
		this.#missing = missing?.clone();
		for (let bitmap of this.#letters.values()) Object.freeze(bitmap);
		this.#gap = gap;
		this.#lineGap = lineGap;
	}

	/** Whether it has every letter of a text, to check a name before writing it. */
	has(text: string): boolean {
		return Array.from(text.normalize()).every(
			(letter) => letter === "\n" || this.#isSpace(letter) || this.#letters.has(letter),
		);
	}

	/**
	 * The size `write` gives a text with the same box, to keep room for it or to center it.
	 *
	 * @example let { width, height } = font.measure(text, { maxWidth: 120 });
	 */
	measure(text: string, box: Font.Box = {}): { width: number; height: number } {
		return this.#sizeOf(this.#fit(text, box));
	}

	/**
	 * A text as one bitmap, transparent around its letters. Lines break at spaces to fit `maxWidth`,
	 * and a word longer than a line is cut. Text past `maxHeight` is left out, and the last line ends
	 * in `…`. Throws a `RangeError` for a letter it lacks, unless it has a `missing` one, and for a box
	 * where not even a letter fits.
	 *
	 * @example font.write("Game over").recolor({ ink: "#d83048" })
	 */
	write(text: string, box: Font.Box & Font.Alignment = {}): Bitmap<Color, Name> {
		let { align = "left" } = box;
		let lines = this.#fit(text, box);
		let { height, width } = this.#sizeOf(lines);
		let [first] = this.#letters.values();
		let { colors, palettes } = first as Bitmap<Color, Name>;
		let written = new Bitmap<Color, Name>({ width, height, palettes }).recolor(colors);
		for (let [index, line] of lines.entries()) {
			let spare = width - this.#widthOf(line);
			let x = { left: 0, center: Math.floor(spare / 2), right: spare }[align];
			let y = index * (this.height + this.#lineGap) + this.baseline;
			for (let letter of line) {
				let bitmap = this.#bitmapOf(letter);
				if (bitmap !== null) {
					let { anchor } = bitmap;
					written.stamp(bitmap, x + anchor.x, y - Math.round(anchor.y) + anchor.y);
				}
				x += (bitmap?.width ?? SPACE) + this.#gap;
			}
		}
		return written;
	}

	/**
	 * A text in parts that each fit the box, for a dialog that shows one after another. Writing a part
	 * with the same box gives the lines it was cut in.
	 *
	 * @example for (let page of font.pages(speech, box)) show(font.write(page, box));
	 */
	pages(text: string, box: Font.Box): string[] {
		let lines = this.#break(text, box);
		let count = this.#linesIn(box);
		if (count === Infinity) return [lines.join("\n")];
		let pages: string[] = [];
		for (let from = 0; from < lines.length; from += count)
			pages.push(lines.slice(from, from + count).join("\n"));
		return pages;
	}

	/** Each letter with its bitmap, which is how a `Sheet` takes them all. */
	[Symbol.iterator](): IterableIterator<[string, Bitmap<Color, Name>]> {
		return this.#letters.entries() as IterableIterator<[string, Bitmap<Color, Name>]>;
	}

	/** Whether a letter leaves an empty place without having a drawing. */
	#isSpace(letter: string): boolean {
		return letter === " " || letter === FIXED_SPACE;
	}

	/** The bitmap of a letter, or `null` for a space. */
	#bitmapOf(letter: string): Bitmap<Color, Name> | null {
		let isSpace = this.#isSpace(letter);
		let bitmap = this.#letters.get(letter) ?? (isSpace ? this.#letters.get(" ") : this.#missing);
		if (bitmap !== undefined) return bitmap;
		if (isSpace) return null;
		throw new RangeError(`The font has no letter ${JSON.stringify(letter)}`);
	}

	/** The width of a line of letters, without a gap after the last. */
	#widthOf(line: Iterable<string>): number {
		let width = -this.#gap;
		for (let letter of line) width += (this.#bitmapOf(letter)?.width ?? SPACE) + this.#gap;
		return Math.max(0, width);
	}

	/** The size of some lines, of one pixel at least, since a bitmap has no smaller one. */
	#sizeOf(lines: ReadonlyArray<string>): { width: number; height: number } {
		return {
			width: Math.max(1, ...lines.map((line) => this.#widthOf(line))),
			height: lines.length * (this.height + this.#lineGap) - this.#lineGap,
		};
	}

	/** How many lines a box holds. */
	#linesIn({ maxHeight = Infinity }: Font.Box): number {
		if (maxHeight === Infinity) return Infinity;
		checkWhole("maxHeight", maxHeight, 1);
		if (maxHeight < this.height)
			throw new RangeError(`A line is ${this.height} tall, and maxHeight is ${maxHeight}`);
		return Math.floor((maxHeight + this.#lineGap) / (this.height + this.#lineGap));
	}

	/** The lines of a text as wide as the box lets them. */
	#break(text: string, { maxWidth = Infinity }: Font.Box): string[] {
		if (maxWidth !== Infinity) checkWhole("maxWidth", maxWidth, 1);
		return text
			.normalize()
			.replaceAll("\r\n", "\n")
			.split("\n")
			.flatMap((paragraph) => this.#wrap(paragraph, maxWidth));
	}

	/** One paragraph in lines. The spaces where it breaks belong to neither line. */
	#wrap(paragraph: string, maxWidth: number): string[] {
		let lines: string[] = [];
		let line = "";
		let width = 0;
		for (let [, spaces = "", word = ""] of paragraph.matchAll(/( *)([^ ]*)/g)) {
			if (word === "") continue;
			let joined = line + spaces + word;
			let added = this.#widthOf(spaces + word) + (line === "" ? 0 : this.#gap);
			if (width + added <= maxWidth) {
				line = joined;
				width += added;
				continue;
			}
			if (line !== "") lines.push(line);
			line = "";
			width = 0;
			for (let letter of word) {
				let own = this.#widthOf([letter]);
				if (own > maxWidth)
					throw new RangeError(`The letter ${letter} is ${own} wide, and maxWidth is ${maxWidth}`);
				let next = width + own + (line === "" ? 0 : this.#gap);
				if (next > maxWidth) {
					lines.push(line);
					line = "";
					next = own;
				}
				line += letter;
				width = next;
			}
		}
		return [...lines, line];
	}

	/** The lines of a text that fit in a box, the last one marked when some did not. */
	#fit(text: string, box: Font.Box): string[] {
		let lines = this.#break(text, box);
		let count = this.#linesIn(box);
		if (lines.length <= count) return lines;
		let { maxWidth = Infinity } = box;
		let last = Array.from(lines[count - 1] as string);
		for (let ending of ENDINGS) {
			if (!this.has(ending) || this.#widthOf(ending) > maxWidth) continue;
			while (last.length > 0 && this.#widthOf(last.concat(Array.from(ending))) > maxWidth)
				last.pop();
			return [...lines.slice(0, count - 1), last.join("").trimEnd() + ending];
		}
		return lines.slice(0, count);
	}
}

/** The types {@link Font} takes. */
export namespace Font {
	/** How letters go together. */
	export interface Options<Color extends string = string, Name extends string = string> {
		/**
		 * Empty pixels between letters.
		 *
		 * @default 1
		 */
		gap?: number;
		/**
		 * Empty pixels between lines.
		 *
		 * @default 1
		 */
		lineGap?: number;
		/** What is drawn for a letter the font lacks. Without it, writing one throws a `RangeError`. */
		missing?: Bitmap<Color, Name>;
	}

	/** The room a text has, in whole pixels. Without a side, that side has no end. */
	export interface Box {
		maxWidth?: number;
		maxHeight?: number;
	}

	/** Where each line goes in the width of the widest one. */
	export interface Alignment {
		/** @default "left" */
		align?: "left" | "center" | "right";
	}
}
