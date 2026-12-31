/**
 * The `@sdxc/gif/encode-animation` entry point: images shown one after another as a GIF. Each is
 * stored as the smallest rectangle that changed, and all share one palette, so what stays still
 * looks the same in every frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image, ImageCodec, Slicer } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { DecodedImage, EncodedImage, ImageError } from "@sdxc/image";
import { quantize } from "@sdxc/image/transform";
import { failure, isFailure, success } from "@sdxc/result";

import type { GIF } from "./gif.js";
import type { Area } from "./writer.js";

import {
	checkSides,
	eachRow,
	settingsOf,
	slicerOf,
	unsupported,
	writeImage,
} from "./encode-job.js";
import { FORMAT } from "./format.js";
import { Palette, pixelsOf, solid } from "./palette.js";
import { control, repeat, screen, trailer } from "./writer.js";

/** The longest time a frame can be shown, in milliseconds. */
const MAX_DURATION = 655_350;

/** The shortest time in hundredths of a second, since browsers slow anything under it to 100 ms. */
const MIN_DELAY = 2;

/** The most times a file can say to play. */
const MAX_PLAYS = 65_536;

/** How many pixels of an animation its colors are chosen from. */
const SAMPLE = 1 << 19;

/** The width the sampled pixels are put in, so choosing colors gives the thread back by rows. */
const SAMPLE_WIDTH = 512;

/** One image ready to write: a color number for each pixel, and its time. */
interface Still {
	numbers: Uint8Array;
	/** Milliseconds. */
	duration: number;
}

/** What is wrong with an animation, or `undefined`. The first image is checked by its readers. */
function flawOf({ frames, plays = Infinity }: GIF.Frames): ImageError | undefined {
	let [first] = frames;
	let isCount = Number.isInteger(plays) && plays >= 1 && plays <= MAX_PLAYS;
	if (!isCount && plays !== Infinity)
		return unsupported(`plays must be from 1 to ${MAX_PLAYS} or Infinity, got ${String(plays)}`);
	for (let [index, { duration, image }] of frames.entries()) {
		if (!(duration > 0 && duration <= MAX_DURATION))
			return unsupported(
				`Frame ${index} needs a duration over 0 and up to ${MAX_DURATION}, got ${String(duration)}`,
			);
		let { data, height, width } = image;
		if (width !== first!.image.width || height !== first!.image.height)
			return new ImageError(
				FORMAT.format,
				"corrupt",
				`Frame ${index} is ${width}×${height}, and the first ${first!.image.width}×${first!.image.height}`,
			);
		if (!(data instanceof Uint8ClampedArray) || data.length !== width * height * 4)
			return new ImageError(FORMAT.format, "corrupt", `Frame ${index} has the wrong data`);
	}
	return undefined;
}

/** The colors that suit every frame together, chosen from pixels taken evenly from all of them. */
async function choosePalette(
	images: ReadonlyArray<Image>,
	colors: number,
	options: ImageCodec.RunOptions,
): Promise<Result<Palette, ImageError>> {
	let total = images.reduce((sum, { height, width }) => sum + width * height, 0);
	let step = Math.ceil(total / SAMPLE) | 1;
	let sample = new Uint32Array(Math.ceil(total / step / SAMPLE_WIDTH + 1) * SAMPLE_WIDTH);
	let palette = new Palette(colors);
	palette.add(0);
	let taken = 0;
	for (let { data } of images) {
		let pixels = pixelsOf(data);
		for (let at = 0; at < pixels.length; at += step) {
			let color = solid(pixels[at]!);
			if (color !== 0) sample[taken++] = color;
		}
	}
	let height = Math.max(1, Math.ceil(taken / SAMPLE_WIDTH));
	let filler = sample[0]!;
	sample.fill(filler, taken, height * SAMPLE_WIDTH);
	let data = new Uint8ClampedArray(sample.buffer, 0, height * SAMPLE_WIDTH * 4);
	let reduced = await quantize(
		{ width: SAMPLE_WIDTH, height, data },
		{ ...options, colors: colors - 1, dither: false },
	).image();
	if (isFailure(reduced)) return reduced;
	for (let color of new Set(pixelsOf(reduced.data.data))) palette.add(solid(color));
	return success(palette);
}

/** Every frame as color numbers of one palette: exact while they fit, and the nearest otherwise. */
async function numberFrames(
	frames: ReadonlyArray<GIF.Frame>,
	{ colors, dither }: Required<GIF.EncodeOptions>,
	slicer: Slicer,
	options: ImageCodec.RunOptions,
): Promise<Result<{ palette: Palette; stills: Still[] }, ImageError>> {
	let palette = new Palette(colors);
	let isExact = true;
	let stills: Still[] = [];
	for (let { duration, image } of frames) {
		let { data, width } = image;
		let numbers = new Uint8Array(data.length / 4);
		let pixels = pixelsOf(data);
		let counted = await eachRow(slicer, image, (y) => {
			isExact &&= palette.number(pixels, numbers, y * width, (y + 1) * width);
		});
		if (isFailure(counted)) return counted;
		if (!isExact) break;
		stills.push({ numbers, duration });
	}
	if (isExact) return success({ palette, stills });

	let images = frames.map(({ image }) => image);
	let chosen = await choosePalette(images, colors, options);
	if (isFailure(chosen)) return chosen;
	stills = [];
	for (let { duration, image } of frames) {
		let { data, width } = image;
		let numbers = new Uint8Array(data.length / 4);
		let pixels = pixelsOf(data);
		let matched = await eachRow(slicer, image, (y) => {
			chosen.data.match(pixels, numbers, { isDithered: dither, width, y });
		});
		if (isFailure(matched)) return matched;
		stills.push({ numbers, duration });
	}
	return success({ palette: chosen.data, stills });
}

/** The smallest area with every pixel `isIn` accepts, or `null` when it accepts none. */
function areaOf(width: number, height: number, isIn: (at: number) => boolean): Area | null {
	let left = width;
	let right = -1;
	let top = height;
	let bottom = -1;
	for (let y = 0; y < height; y++) {
		let row = y * width;
		let from = 0;
		while (from < width && !isIn(row + from)) from++;
		if (from === width) continue;
		let to = width - 1;
		while (!isIn(row + to)) to--;
		left = Math.min(left, from);
		right = Math.max(right, to);
		top = Math.min(top, y);
		bottom = y;
	}
	return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** The smallest area that holds two others. */
function union(one: Area | null, other: Area): Area {
	if (one === null) return other;
	let x = Math.min(one.x, other.x);
	let y = Math.min(one.y, other.y);
	let right = Math.max(one.x + one.width, other.x + other.width);
	let bottom = Math.max(one.y + one.height, other.y + other.height);
	return { x, y, width: right - x, height: bottom - y };
}

/** Joins each frame equal to the one before it, while their time fits in one. */
function joinEqual(stills: ReadonlyArray<Still>): Still[] {
	let joined: Still[] = [];
	for (let still of stills) {
		let last = joined.at(-1);
		let isEqual = last?.numbers.every((number, at) => number === still.numbers[at]) ?? false;
		if (last && isEqual && last.duration + still.duration <= MAX_DURATION)
			last.duration += still.duration;
		else joined.push({ ...still });
	}
	return joined;
}

/**
 * Encodes images as an animated GIF. Returns at once; the work starts when a reader is called.
 * Up to `colors` in all the frames together are written exactly. Times are stored in hundredths
 * of a second without drifting, 20 milliseconds at least. A wrong frame or option fails the readers.
 *
 * @param animation - The frames, all of one size, and how many times they play
 * @param options - `colors`, `dither`, `signal` and `budget`
 * @returns The readers: `bytes()`, `blob()` and `stream()`
 * @example encodeAnimation({ frames: [{ image: open, duration: 900 }, { image: shut, duration: 100 }] })
 */
export function encodeAnimation(
	animation: GIF.Frames,
	options: GIF.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	let { frames, plays = Infinity } = animation;
	let source = frames[0]?.image ?? emptyAnimation();
	return new EncodedImage(FORMAT, source, options, async (job) => {
		let settings = settingsOf(options);
		if (isFailure(settings)) return settings;
		let flaw = flawOf(animation);
		if (flaw) return failure(flaw);
		let { height, width } = frames[0]!.image;
		let fits = checkSides(width, height);
		if (isFailure(fits)) return fits;

		let slicer = slicerOf(job);
		let { budget, signal } = job;
		let numbered = await numberFrames(frames, settings.data, slicer, { budget, signal });
		if (isFailure(numbered)) return numbered;
		let { palette } = numbered.data;
		let stills = joinEqual(numbered.data.stills);
		let isSeeThrough = palette.transparent >= 0;
		if (stills.length > 1 && !isSeeThrough) palette.add(0);
		let { depth, transparent } = palette;

		job.write(screen(width, height, palette));
		if (stills.length > 1 && plays > 1) job.write(repeat(plays === Infinity ? 0 : plays - 1));
		let base: Uint8Array | undefined;
		let elapsed = 0;
		let shown = 0;
		for (let [index, { duration, numbers }] of stills.entries()) {
			let before = base;
			let next = stills[index + 1]?.numbers;
			let whole = { x: 0, y: 0, width, height };
			let area = before ? areaOf(width, height, (at) => numbers[at] !== before[at]) : whole;
			let gone =
				next && isSeeThrough
					? areaOf(width, height, (at) => next[at] === transparent && numbers[at] !== transparent)
					: null;
			if (gone) area = union(area, gone);
			area ??= { x: 0, y: 0, width: 1, height: 1 };

			elapsed += duration;
			let delay = Math.min(0xffff, Math.max(MIN_DELAY, Math.round(elapsed / 10) - shown));
			shown += delay;
			let isCleared = gone !== null;
			if (stills.length > 1 || isSeeThrough) job.write(control({ delay, isCleared, transparent }));
			let part = cut(numbers, width, area, transparent >= 0 ? before : undefined, transparent);
			let written = await writeImage(job, slicer, area, { depth, numbers: part });
			if (isFailure(written)) return written;
			base = isCleared ? cleared(numbers, width, area, transparent) : numbers;
		}
		job.write(trailer());
		return success(undefined);
	});
}

/** A source whose readers say that an animation needs a frame. */
function emptyAnimation(): DecodedImage {
	return new DecodedImage(FORMAT.format, undefined, undefined, async () =>
		failure(new ImageError(FORMAT.format, "corrupt", "An animation needs a frame")),
	);
}

/** The numbers of an area, transparent where `before` already shows them. */
function cut(
	numbers: Uint8Array,
	width: number,
	area: Area,
	before: Uint8Array | undefined,
	transparent: number,
): Uint8Array {
	let part = new Uint8Array(area.width * area.height);
	for (let y = 0; y < area.height; y++) {
		let from = (area.y + y) * width + area.x;
		for (let x = 0; x < area.width; x++) {
			let number = numbers[from + x]!;
			part[y * area.width + x] = before && before[from + x] === number ? transparent : number;
		}
	}
	return part;
}

/** A copy of the numbers with an area made transparent, as the canvas is left after its frame. */
function cleared(numbers: Uint8Array, width: number, area: Area, transparent: number): Uint8Array {
	let copy = numbers.slice();
	for (let y = area.y; y < area.y + area.height; y++)
		copy.fill(transparent, y * width + area.x, y * width + area.x + area.width);
	return copy;
}
