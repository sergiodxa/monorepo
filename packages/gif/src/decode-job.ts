/**
 * The decoder behind `decode` and `decodeAnimation`: it reads the images of a file in order, draws
 * each over the previous ones as a browser does, and stops after the first unless every frame is
 * wanted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, Slicer } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { checkMaxPixels, createSlicer, ImageError } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { GIF } from "./gif.js";
import type { FrameHeader } from "./scanner.js";

import { FORMAT } from "./format.js";
import { Input, truncated } from "./input.js";
import { LZWDecoder } from "./lzw-decoder.js";
import { corrupt, Scanner } from "./scanner.js";

/** Pixels expanded per millisecond, a low figure for runtimes whose clock stands still. */
const PIXELS_PER_MS = 50_000;

/** How much compressed data is expanded at a time, between checks of the budget. */
const PART_BYTES = 1 << 14;

/** Opaque black in the byte order of this machine, for a color number past the table. */
const BLACK = new Uint32Array(Uint8Array.of(0, 0, 0, 255).buffer)[0]!;

/** Where each pass of an interlaced image starts, and how many rows it skips. */
const PASSES = [
	[0, 8],
	[4, 8],
	[2, 4],
	[1, 2],
] as const;

/** The milliseconds browsers show a frame that asks for 10 or less, which files use for "any". */
const DEFAULT_DURATION = 100;

/** An image with every frame of its file, which `decodeAnimation` takes out of a decode. */
export interface Animated extends Image {
	animation?: GIF.Animation;
}

/** The colors of a frame as whole pixels, transparent for its transparent number. */
function colorsOf({ palette, transparent }: FrameHeader): Uint32Array {
	let colors = new Uint32Array(256).fill(BLACK);
	let bytes = new Uint8Array(colors.buffer);
	for (let index = 0; index * 3 < palette.length; index++)
		bytes.set(palette.subarray(index * 3, index * 3 + 3), index * 4);
	if (transparent >= 0) colors[transparent] = 0;
	return colors;
}

/** The rows of an interlaced frame in the order they are stored. */
function rowOrder({ height, interlaced }: FrameHeader): Uint16Array | undefined {
	if (!interlaced) return undefined;
	let order = new Uint16Array(height);
	let stored = 0;
	for (let [start, step] of PASSES)
		for (let row = start; row < height; row += step) order[stored++] = row;
	return order;
}

/** The canvas frames are drawn on, with the undo each of them asks for. */
class Canvas {
	/** One number for each pixel, sharing the memory of an `Image`. */
	pixels: Uint32Array;
	readonly width: number;
	readonly height: number;

	/** Draws on `pixels`. */
	constructor(width: number, height: number, pixels: Uint32Array) {
		this.width = width;
		this.height = height;
		this.pixels = pixels;
	}

	/** Draws the stored rows `from` to `to` of a frame, leaving out what falls outside. */
	draw(frame: FrameHeader, look: Look, indexes: Uint8Array, from: number, to: number): void {
		let { transparent } = frame;
		let { colors, order } = look;
		let columns = Math.min(frame.width, this.width - frame.x);
		for (let stored = from; stored < to; stored++) {
			let y = frame.y + (order?.[stored] ?? stored);
			if (y >= this.height) continue;
			let source = stored * frame.width;
			let target = y * this.width + frame.x;
			for (let x = 0; x < columns; x++) {
				let index = indexes[source + x]!;
				if (index !== transparent) this.pixels[target + x] = colors[index]!;
			}
		}
	}

	/** Makes the place of a frame transparent. */
	clear({ height, width, x, y }: FrameHeader): void {
		let right = Math.min(x + width, this.width);
		let bottom = Math.min(y + height, this.height);
		if (x >= right) return;
		for (let row = y; row < bottom; row++)
			this.pixels.fill(0, row * this.width + x, row * this.width + right);
	}
}

/** What drawing a frame needs besides its header. */
interface Look {
	colors: Uint32Array;
	order: Uint16Array | undefined;
}

/**
 * Expands the data of a frame into `indexes`, calling `onRows` with how many of its rows are
 * whole after each part.
 */
async function expand(
	input: Input,
	frame: FrameHeader,
	indexes: Uint8Array,
	slicer: Slicer,
	onRows: (rows: number) => void,
): Promise<Result<void, ImageError>> {
	let decoder = new LZWDecoder(frame.codeSize, indexes);
	let part = new Uint8Array(PART_BYTES);
	let filled = 0;
	let isLast = false;
	while (!isLast) {
		let length = input.bytes[input.offset];
		if (length === undefined || input.bytes.length - input.offset < 1 + length) {
			let more = await input.more();
			if (isFailure(more)) return more;
			if (!more.data) return failure(truncated("The file ends inside an image"));
			continue;
		}
		let start = input.offset + 1;
		input.offset = start + length;
		if (!decoder.isDone) {
			part.set(input.bytes.subarray(start, input.offset), filled);
			filled += length;
		}
		isLast = length === 0;
		if (!isLast && filled < PART_BYTES - 255) continue;
		let before = decoder.position;
		decoder.push(part, filled);
		filled = 0;
		if (decoder.isBroken) return failure(corrupt("An image has a code that was never defined"));
		onRows(Math.floor(decoder.position / frame.width));
		if (!slicer.due(decoder.position - before)) continue;
		let resumed = await slicer.yield();
		if (isFailure(resumed)) return resumed;
	}
	if (decoder.position === indexes.length) return success(undefined);
	return failure(truncated("The data of an image ends before its last pixel"));
}

/**
 * The next image of the file, or `null` after the last one. Many files lack the byte that ends
 * them, so one that stops between two blocks is whole once it `hasFrames`.
 */
async function nextFrame(
	input: Input,
	scanner: Scanner,
	hasFrames: boolean,
): Promise<Result<FrameHeader | null, ImageError>> {
	while (true) {
		let found = scanner.next(input);
		if (found instanceof ImageError) return failure(found);
		if (found === "end") return success(null);
		if (found !== "more") return success(found);
		let more = await input.more();
		if (isFailure(more)) return more;
		if (more.data) continue;
		return hasFrames && input.offset === input.bytes.length
			? success(null)
			: failure(truncated("The file ends inside a block"));
	}
}

/**
 * Reads a file for `DecodedImage`. The first image is the one its readers answer; with
 * `isAnimated`, every frame is read before the last row is published, and `animation` holds them.
 */
export async function decodeGIF(
	job: DecodedImage.Job<Animated>,
	isAnimated: boolean,
): Promise<Result<void, ImageError>> {
	let input = new Input(job);
	try {
		return await readFrames(job, input, isAnimated);
	} finally {
		input.release();
	}
}

/** The work of `decodeGIF`, which lets go of the input whatever it answers. */
async function readFrames(
	job: DecodedImage.Job<Animated>,
	input: Input,
	isAnimated: boolean,
): Promise<Result<void, ImageError>> {
	let scanner = new Scanner();
	let first = await nextFrame(input, scanner, false);
	if (isFailure(first)) return first;
	if (first.data === null) return failure(corrupt("The file has no image"));
	let { height, width } = scanner;
	let fits = checkMaxPixels(FORMAT.format, width, height, job.maxPixels);
	if (isFailure(fits)) return fits;
	let image: Animated = { width, height, data: new Uint8ClampedArray(width * height * 4) };
	let alpha = scanner.hasAlpha(first.data);
	let resumed = await job.header({ format: FORMAT.format, width, height, alpha }, image);
	if (isFailure(resumed)) return resumed;

	let slicer = createSlicer(FORMAT.format, {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: PIXELS_PER_MS,
	});
	let canvas = new Canvas(width, height, new Uint32Array(image.data.buffer));
	let frames: GIF.Frame[] = [];
	let indexes = new Uint8Array(0);
	let frame: FrameHeader | null = first.data;
	while (frame !== null) {
		let current: FrameHeader = frame;
		let size = current.width * current.height;
		let isSmall = checkMaxPixels(FORMAT.format, current.width, current.height, job.maxPixels);
		if (isFailure(isSmall)) return isSmall;
		if (width * height * (frames.length + 1) > job.maxPixels) {
			let message = `${frames.length + 1} frames of ${width}×${height} exceed maxPixels ${job.maxPixels}`;
			return failure(new ImageError(FORMAT.format, "unsupported", message));
		}
		let undo = current.disposal === "restore" && isAnimated ? canvas.pixels.slice() : undefined;
		let look = { colors: colorsOf(current), order: rowOrder(current) };
		if (indexes.length < size) indexes = new Uint8Array(size);
		let drawn = 0;
		let expanded = await expand(input, current, indexes.subarray(0, size), slicer, (rows) => {
			canvas.draw(current, look, indexes, drawn, rows);
			drawn = rows;
			if (!isAnimated && !look.order) job.rows(Math.min(current.y + rows, height));
		});
		if (isFailure(expanded)) return expanded;
		if (!isAnimated) break;

		let delay = current.delay * 10;
		let shown = canvas.pixels.slice();
		frames.push({
			image: { width, height, data: new Uint8ClampedArray(shown.buffer) },
			duration: delay <= 10 ? DEFAULT_DURATION : delay,
		});
		if (undo) canvas.pixels = undo;
		else if (current.disposal === "clear") canvas.clear(current);
		if (slicer.due(width * height)) {
			let yielded = await slicer.yield();
			if (isFailure(yielded)) return yielded;
		}
		let next = await nextFrame(input, scanner, true);
		if (isFailure(next)) return next;
		frame = next.data;
	}
	if (isAnimated) image.animation = { width, height, frames, plays: scanner.plays };
	job.rows(height);
	return success(undefined);
}
