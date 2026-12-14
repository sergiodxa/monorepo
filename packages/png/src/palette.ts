/**
 * Indexed-color output: counts an image's distinct RGBA values, giving up at the 257th, and
 * when 256 or fewer remain builds the `PLTE` and `tRNS` payloads and packs rows of palette
 * indices at the smallest bit depth that holds them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageBand, ImageError, Slicer } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

/** The most entries a `PLTE` chunk holds. */
const MAX_COLORS = 256;

/** Slots in the color table: four per possible entry, so probes stay short. */
const SLOTS = 1024;

/** Collects distinct colors until there are more than a palette holds. */
export class ColorCounter {
	/** Distinct colors seen, in first-seen order; past 256 the counter stops. */
	size = 0;
	#slots = new Int16Array(SLOTS);
	#keys = new Uint32Array(SLOTS);
	#colors = new Uint32Array(MAX_COLORS);

	/** Whether every color so far fits a palette. */
	get fits(): boolean {
		return this.size <= MAX_COLORS;
	}

	/**
	 * Adds the `count` pixels starting at byte `start` of `data`; false, and the counter stops,
	 * once a 257th color appears.
	 */
	add(data: Uint8Array, start: number, count: number): boolean {
		if (!this.fits) return false;
		let previous = -1;
		for (let index = start, end = start + count * 4; index < end; index += 4) {
			let word = wordAt(data, index);
			if (word === previous) continue;
			previous = word;
			if (this.#entry(word) < 0) return false;
		}
		return true;
	}

	/** The palette for the colors counted; call only while {@link ColorCounter.fits}. */
	palette(): Palette {
		return new Palette(this, this.#colors.subarray(0, this.size));
	}

	/**
	 * The first-seen index of `word`, added when new, or -1 once the colors outgrow a palette.
	 * A slot stores the index plus one, so zero marks an empty slot.
	 */
	#entry(word: number): number {
		for (let probe = slotOf(word); ; probe = (probe + 1) & (SLOTS - 1)) {
			let stored = this.#slots[probe] as number;
			if (stored === 0) break;
			if (this.#keys[probe] === word) return stored - 1;
		}
		if (this.size === MAX_COLORS) {
			this.size++;
			return -1;
		}
		let entry = this.size++;
		this.#colors[entry] = word;
		let probe = slotOf(word);
		while (this.#slots[probe] !== 0) probe = (probe + 1) & (SLOTS - 1);
		this.#slots[probe] = entry + 1;
		this.#keys[probe] = word;
		return entry;
	}

	/** The first-seen index of a color already counted. */
	indexOf(word: number): number {
		return this.#entry(word);
	}
}

/**
 * A palette ordered with its translucent entries first, so `tRNS` lists only those, and the
 * rows it packs.
 */
export class Palette {
	/** Bits per index: 1, 2, 4 or 8, the fewest that address every entry. */
	readonly depth: number;
	/** The `PLTE` payload: red, green and blue per entry. */
	readonly plte: Uint8Array;
	/** The `tRNS` payload, an alpha per translucent entry, or `undefined` when all are opaque. */
	readonly trns: Uint8Array | undefined;
	#counter: ColorCounter;
	/** The final index of each color by its first-seen index. */
	#indices: Uint8Array;

	/** @param colors - The counted colors as words, in first-seen order */
	constructor(counter: ColorCounter, colors: Uint32Array) {
		this.#counter = counter;
		let count = colors.length;
		this.depth = depthFor(count);
		let order = Array.from(colors.keys());
		let translucent = order.filter((entry) => (colors[entry] as number) >>> 24 !== 255);
		let opaque = order.filter((entry) => (colors[entry] as number) >>> 24 === 255);
		this.#indices = new Uint8Array(count);
		this.plte = new Uint8Array(count * 3);
		let alphas = new Uint8Array(translucent.length);
		for (let [index, entry] of [...translucent, ...opaque].entries()) {
			let word = colors[entry] as number;
			this.#indices[entry] = index;
			this.plte[index * 3] = word & 0xff;
			this.plte[index * 3 + 1] = (word >>> 8) & 0xff;
			this.plte[index * 3 + 2] = (word >>> 16) & 0xff;
			if (index < alphas.length) alphas[index] = word >>> 24;
		}
		this.trns = alphas.length > 0 ? alphas : undefined;
	}

	/** The bytes one packed row of `width` indices takes. */
	rowLength(width: number): number {
		return Math.ceil((width * this.depth) / 8);
	}

	/**
	 * Packs the `width` pixels starting at byte `start` of `pixels` into `into` as palette indices,
	 * the leftmost in the high bits of each byte, and returns the row's bytes.
	 */
	pack(pixels: Uint8Array, start: number, width: number, into: Uint8Array): Uint8Array {
		let { depth } = this;
		let row = into.subarray(0, this.rowLength(width));
		row.fill(0);
		let previous = -1;
		let index = 0;
		for (let x = 0, at = start; x < width; x++, at += 4) {
			let word = wordAt(pixels, at);
			if (word !== previous) {
				previous = word;
				index = this.#indices[this.#counter.indexOf(word)] as number;
			}
			if (depth === 8) row[x] = index;
			else {
				let bit = x * depth;
				row[bit >> 3] = (row[bit >> 3] as number) | (index << (8 - depth - (bit & 7)));
			}
		}
		return row;
	}
}

/**
 * Wraps `bands` so they are counted as they are read: resolves once the source ends with the
 * palette for its 256 or fewer colors, or as soon as a 257th color appears without one, with a
 * stream that replays every band read so far and then the rest. A source that errors resolves
 * without a palette, and the replay errors the same way.
 */
export async function countBands(
	bands: ReadableStream<ImageBand>,
	slicer: Slicer,
): Promise<Result<{ palette: Palette | undefined; bands: ReadableStream<ImageBand> }, ImageError>> {
	let reader = bands.getReader();
	let counter = new ColorCounter();
	let seen: ImageBand[] = [];
	let failed: { error: unknown } | undefined;
	while (counter.fits) {
		let next = await read(reader);
		if ("error" in next) {
			failed = next;
			break;
		}
		if (next.done) break;
		let band = next.value;
		seen.push(band);
		let counted = await countBand(counter, band, slicer);
		if (isFailure(counted)) {
			reader.cancel().catch(() => undefined);
			return counted;
		}
	}
	let palette = counter.fits && !failed ? counter.palette() : undefined;
	let replay = new ReadableStream<ImageBand>({
		start(controller) {
			for (let band of seen) controller.enqueue(band);
			if (failed) controller.error(failed.error);
		},
		async pull(controller) {
			let next = await reader.read();
			if (next.done) controller.close();
			else controller.enqueue(next.value);
		},
		cancel(reason) {
			return reader.cancel(reason);
		},
	});
	return success({ palette, bands: replay });
}

/** The reader's next result, or what reading it threw. */
async function read(
	reader: ReadableStreamDefaultReader<ImageBand>,
): Promise<{ done: true } | { done: false; value: ImageBand } | { error: unknown }> {
	try {
		let next = await reader.read();
		return next.done ? { done: true } : { done: false, value: next.value };
	} catch (error) {
		return { error };
	}
}

/** Counts `band` row by row, yielding whenever the slice's budget is spent. */
async function countBand(
	counter: ColorCounter,
	band: ImageBand,
	slicer: Slicer,
): Promise<Result<void, ImageError>> {
	let pixels = new Uint8Array(band.data.buffer, band.data.byteOffset, band.data.length);
	for (let row = 0; row < band.height; row++) {
		if (!counter.add(pixels, row * band.width * 4, band.width)) return success(undefined);
		if (slicer.due(band.width)) {
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
	}
	return success(undefined);
}

/** The fewest bits per index, of the depths PNG allows, that address `count` entries. */
function depthFor(count: number): number {
	if (count <= 2) return 1;
	if (count <= 4) return 2;
	if (count <= 16) return 4;
	return 8;
}

/** The pixel at byte `at` as `r | g << 8 | b << 16 | a << 24`, unsigned. */
function wordAt(data: Uint8Array, at: number): number {
	return (
		((data[at] as number) |
			((data[at + 1] as number) << 8) |
			((data[at + 2] as number) << 16) |
			((data[at + 3] as number) << 24)) >>>
		0
	);
}

/** The table slot a color's probe starts at. */
function slotOf(word: number): number {
	return Math.imul(word, 0x9e3779b1) >>> 22;
}
