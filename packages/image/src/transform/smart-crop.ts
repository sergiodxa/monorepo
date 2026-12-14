/**
 * `smartCrop` and `smartCropRegion`: the crop window holding the most of what draws the eye,
 * scored on a small copy of the image by edge energy, detail, saturation and skin tones, with
 * a mild preference for the center and the thirds, so a `cover` fit keeps the subject.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { ImageCodec, ImageError, ImageInfo } from "../image.js";

import { abortError } from "../abort.js";
import { createSlicer } from "../slicer.js";

import type { Region } from "./geometry.js";
import type { Source } from "./run.js";

import { copyRegion } from "./geometry.js";
import { integerProblem, invalid, numberProblem } from "./options.js";
import { eachRow, FORMAT, openRows, wholeImage } from "./run.js";

/** The longest side of the copy the saliency is scored on, in cells. */
const ANALYSIS_SIZE = 256;

/** The most source samples averaged per cell along each axis; the rest are skipped. */
const SAMPLES_PER_CELL = 4;

/** Window positions tried along each axis before the best one is refined pixel by pixel. */
const COARSE_POSITIONS = 48;

/** Source pixels the analysis reads per millisecond, counting only the sampled ones. */
const SAMPLE_PIXELS_PER_MS = 20_000;

/** Pixels the crop copies per millisecond on the slowest measured runtime. */
const COPY_PIXELS_PER_MS = 200_000;

/** The direction of skin tones in RGB, normalized; a color's distance from it scores skin. */
const SKIN = normalized(0.78, 0.57, 0.44);

/** Floats kept per cell: alpha-weighted red, green, blue, alpha, luma, luma squared, samples. */
const CELL = 7;

/**
 * The crop window: either `width` × `height` source pixels, or the largest window of an
 * `aspect` ratio (width over height) that fits, which a `cover` resize then scales.
 */
export interface SmartCropOptions extends ImageCodec.RunOptions {
	width?: number;
	height?: number;
	aspect?: number;
}

/**
 * The window of the size `options` asks for that holds the most salient part of the source,
 * at full resolution. Needs the whole source before the first row; the analysis runs on a
 * copy at most 256 pixels across as the rows arrive.
 *
 * @example let square = smartCrop(photo, { aspect: 1 });
 * @example let card = resize(smartCrop(photo, { aspect: 1200 / 630 }), { width: 1200, height: 630 });
 */
export function smartCrop(source: Source, options: SmartCropOptions): DecodedImage {
	return wholeImage(source, options, (info) => {
		let window = windowSize(info, options);
		if (isFailure(window)) return window;
		let { width, height } = window.data;
		let saliency = new Saliency(info.width, info.height);
		return success({
			pixelsPerMs: COPY_PIXELS_PER_MS,
			size: { width, height, alpha: info.alpha },
			scan: (data, offset, y) => void saliency.scan(data, offset, y),
			plan: (image) => success(copyRegion(image, saliency.region(window.data), info.alpha)),
		});
	});
}

/**
 * The region {@link smartCrop} would cut, for a caller that crops or resizes itself; fails
 * through the result as the transforms fail through their readers.
 *
 * @example let region = await smartCropRegion(photo, { aspect: 1 });
 * @example if (isSuccess(region)) card = resize(crop(photo, region.data), { width: 420, height: 420 });
 */
export async function smartCropRegion(
	source: Source,
	options: SmartCropOptions,
): Promise<Result<Region, ImageError>> {
	let { signal, budget } = options;
	if (signal?.aborted) return failure(abortError(FORMAT, signal));
	let opened = await openRows(source, signal);
	if (isFailure(opened)) return opened;
	let rows = opened.data;
	try {
		let { info } = rows;
		let window = windowSize(info, options);
		if (isFailure(window)) return window;
		let saliency = new Saliency(info.width, info.height);
		let slicer = createSlicer(FORMAT, { signal, budget, pixelsPerMs: SAMPLE_PIXELS_PER_MS });
		let read = await eachRow(rows, slicer, info.height, (data, offset, y) =>
			saliency.scan(data, offset, y),
		);
		if (isFailure(read)) return read;
		return success(saliency.region(window.data));
	} finally {
		rows.close();
	}
}

/** The window size `options` asks for in `info`'s image, or the `"unsupported"` failure. */
function windowSize(
	info: ImageInfo,
	options: SmartCropOptions,
): Result<{ width: number; height: number }, ImageError> {
	let { width, height, aspect } = options;
	if (aspect !== undefined) {
		if (width !== undefined || height !== undefined) {
			return invalid("smartCrop: pass either aspect or width and height");
		}
		let problem = numberProblem("smartCrop: aspect", aspect, 1e-6, 1e6);
		if (problem) return invalid(problem);
		if (info.width / info.height > aspect) {
			return success({
				width: clamp(Math.round(info.height * aspect), 1, info.width),
				height: info.height,
			});
		}
		return success({
			width: info.width,
			height: clamp(Math.round(info.width / aspect), 1, info.height),
		});
	}
	let problem =
		integerProblem("smartCrop: width", width, 1, info.width) ??
		integerProblem("smartCrop: height", height, 1, info.height);
	if (problem) return invalid(`${problem} for a ${info.width}×${info.height} source`);
	return success({ width: width as number, height: height as number });
}

/**
 * A saliency map of a source too large to score whole: each source row is sampled into cells
 * of `factor` × `factor` pixels as it arrives, and {@link Saliency.region} scores windows on
 * the cells.
 */
class Saliency {
	#width: number;
	#height: number;
	#factor: number;
	#step: number;
	#columns: number;
	#rows: number;
	#cells: Float64Array;

	/**
	 * @param width - The source's width
	 * @param height - The source's height
	 */
	constructor(width: number, height: number) {
		this.#width = width;
		this.#height = height;
		this.#factor = Math.max(1, Math.ceil(Math.max(width, height) / ANALYSIS_SIZE));
		this.#step = Math.max(1, Math.floor(this.#factor / SAMPLES_PER_CELL));
		this.#columns = Math.ceil(width / this.#factor);
		this.#rows = Math.ceil(height / this.#factor);
		this.#cells = new Float64Array(this.#columns * this.#rows * CELL);
	}

	/** Adds source row `y`'s samples to its cells; returns how many pixels it sampled. */
	scan(data: Uint8ClampedArray, offset: number, y: number): number {
		let factor = this.#factor;
		let step = this.#step;
		if ((y % factor) % step !== 0) return 0;
		let cells = this.#cells;
		let base = Math.floor(y / factor) * this.#columns * CELL;
		let width = this.#width;
		let sampled = 0;
		for (let x = 0; x < width; x += step) {
			let cell = base + Math.floor(x / factor) * CELL;
			let index = offset + x * 4;
			let alpha = data[index + 3] as number;
			let r = data[index] as number;
			let g = data[index + 1] as number;
			let b = data[index + 2] as number;
			let luma = ((54 * r + 183 * g + 19 * b) * alpha) / (256 * 255);
			cells[cell] = (cells[cell] as number) + r * alpha;
			cells[cell + 1] = (cells[cell + 1] as number) + g * alpha;
			cells[cell + 2] = (cells[cell + 2] as number) + b * alpha;
			cells[cell + 3] = (cells[cell + 3] as number) + alpha;
			cells[cell + 4] = (cells[cell + 4] as number) + luma;
			cells[cell + 5] = (cells[cell + 5] as number) + luma * luma;
			cells[cell + 6] = (cells[cell + 6] as number) + 1;
			sampled++;
		}
		return sampled;
	}

	/** The `window`-sized region of the source with the highest weighted saliency. */
	region(window: { width: number; height: number }): Region {
		let width = this.#width;
		let height = this.#height;
		if (window.width === width && window.height === height)
			return { left: 0, top: 0, width, height };
		let factor = this.#factor;
		let columns = this.#columns;
		let rows = this.#rows;
		let span = {
			width: clamp(Math.round(window.width / factor), 1, columns),
			height: clamp(Math.round(window.height / factor), 1, rows),
		};
		let best = bestWindow(this.#scores(), columns, rows, span);
		let left = Math.round(best.x * factor + (span.width * factor - window.width) / 2);
		let top = Math.round(best.y * factor + (span.height * factor - window.height) / 2);
		return {
			left: clamp(left, 0, width - window.width),
			top: clamp(top, 0, height - window.height),
			width: window.width,
			height: window.height,
		};
	}

	/**
	 * Each cell's saliency: edge energy (Sobel over the cells' luma) plus the detail inside the
	 * cell (its luma's standard deviation), saturation and skin tone, weighted by alpha.
	 */
	#scores(): Float32Array {
		let columns = this.#columns;
		let rows = this.#rows;
		let cells = this.#cells;
		let count = columns * rows;
		let luma = new Float32Array(count);
		for (let index = 0; index < count; index++) {
			let samples = cells[index * CELL + 6] as number;
			luma[index] = samples > 0 ? (cells[index * CELL + 4] as number) / samples / 255 : 0;
		}
		let scores = new Float32Array(count);
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < columns; x++) {
				let index = y * columns + x;
				let cell = index * CELL;
				let samples = cells[cell + 6] as number;
				let alphaSum = cells[cell + 3] as number;
				if (samples === 0 || alphaSum === 0) continue;
				let edge = sobel(luma, columns, rows, x, y);
				let mean = (cells[cell + 4] as number) / samples;
				let spread =
					Math.sqrt(Math.max(0, (cells[cell + 5] as number) / samples - mean * mean)) / 127.5;
				let r = (cells[cell] as number) / alphaSum;
				let g = (cells[cell + 1] as number) / alphaSum;
				let b = (cells[cell + 2] as number) / alphaSum;
				let detail = Math.min(1, edge + spread);
				let color = 0.25 * saturation(r, g, b) + 0.6 * skin(r, g, b);
				scores[index] = (alphaSum / samples / 255) * (detail + color);
			}
		}
		return scores;
	}
}

/** The Sobel gradient's magnitude at a cell, edges repeated, scaled so a full step is 1. */
function sobel(luma: Float32Array, columns: number, rows: number, x: number, y: number): number {
	let left = x > 0 ? x - 1 : x;
	let right = x < columns - 1 ? x + 1 : x;
	let up = (y > 0 ? y - 1 : y) * columns;
	let down = (y < rows - 1 ? y + 1 : y) * columns;
	let middle = y * columns;
	let at = (row: number, column: number) => luma[row + column] as number;
	let gx =
		at(up, right) +
		2 * at(middle, right) +
		at(down, right) -
		at(up, left) -
		2 * at(middle, left) -
		at(down, left);
	let gy =
		at(down, left) +
		2 * at(down, x) +
		at(down, right) -
		at(up, left) -
		2 * at(up, x) -
		at(up, right);
	return Math.min(1, Math.sqrt(gx * gx + gy * gy) / 4);
}

/** HSV saturation from 0 to 1, faded out near black, where it means nothing. */
function saturation(r: number, g: number, b: number): number {
	let max = Math.max(r, g, b);
	if (max === 0) return 0;
	let value = max / 255;
	return ((max - Math.min(r, g, b)) / max) * clamp((value - 0.05) / 0.2, 0, 1);
}

/** How close a color's direction is to skin's, 0 to 1, for colors from dark to light. */
function skin(r: number, g: number, b: number): number {
	let length = Math.sqrt(r * r + g * g + b * b);
	if (length === 0) return 0;
	let brightness = (r + g + b) / (3 * 255);
	if (brightness < 0.2) return 0;
	let dr = r / length - (SKIN[0] as number);
	let dg = g / length - (SKIN[1] as number);
	let db = b / length - (SKIN[2] as number);
	let closeness = 1 - Math.sqrt(dr * dr + dg * dg + db * db);
	return closeness > 0.8 ? (closeness - 0.8) / 0.2 : 0;
}

/**
 * The top-left cell of the `span`-sized window with the highest score, each cell weighted by a
 * prior over its place in the window. Positions are tried coarsely, then around the best one
 * cell by cell; among equal scores the window nearest the center wins.
 */
function bestWindow(
	scores: Float32Array,
	columns: number,
	rows: number,
	span: { width: number; height: number },
): { x: number; y: number } {
	let priorX = prior(span.width);
	let priorY = prior(span.height);
	let maxX = columns - span.width;
	let maxY = rows - span.height;
	let stepX = Math.max(1, Math.ceil((maxX + 1) / COARSE_POSITIONS));
	let stepY = Math.max(1, Math.ceil((maxY + 1) / COARSE_POSITIONS));
	let profile = new Float64Array(columns);
	let best = { x: Math.round(maxX / 2), y: Math.round(maxY / 2), score: -1 };
	let search = (
		fromX: number,
		toX: number,
		everyX: number,
		fromY: number,
		toY: number,
		everyY: number,
	) => {
		for (let y = fromY; y <= toY; y += everyY) {
			profile.fill(0);
			for (let j = 0; j < span.height; j++) {
				let weight = priorY[j] as number;
				let row = (y + j) * columns;
				for (let x = 0; x < columns; x++) {
					profile[x] = (profile[x] as number) + weight * (scores[row + x] as number);
				}
			}
			for (let x = fromX; x <= toX; x += everyX) {
				let sum = 0;
				for (let i = 0; i < span.width; i++)
					sum += (priorX[i] as number) * (profile[x + i] as number);
				let offCenter = Math.hypot(maxX ? x / maxX - 0.5 : 0, maxY ? y / maxY - 0.5 : 0);
				let score = sum * (1 - 0.02 * offCenter) - 1e-9 * offCenter;
				if (score > best.score) best = { x, y, score };
			}
		}
	};
	search(0, maxX, stepX, 0, maxY, stepY);
	let coarse = { ...best };
	search(
		Math.max(0, coarse.x - stepX + 1),
		Math.min(maxX, coarse.x + stepX - 1),
		1,
		Math.max(0, coarse.y - stepY + 1),
		Math.min(maxY, coarse.y + stepY - 1),
		1,
	);
	return { x: best.x, y: best.y };
}

/**
 * How much a cell counts by its place across a window `size` cells long: most on the
 * thirds, a little less in the center, about half at the edges.
 */
function prior(size: number): Float64Array {
	let weights = new Float64Array(size);
	for (let index = 0; index < size; index++) {
		let t = (index + 0.5) / size;
		let center = 1 - (2 * t - 1) ** 2;
		let third = Math.min(Math.abs(t - 1 / 3), Math.abs(t - 2 / 3)) * 6;
		weights[index] = 0.55 + 0.25 * center + 0.2 * Math.max(0, 1 - third * third);
	}
	return weights;
}

/** `value` held between `min` and `max`. */
function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

/** `[r, g, b]` scaled to length 1. */
function normalized(r: number, g: number, b: number): [number, number, number] {
	let length = Math.sqrt(r * r + g * g + b * b);
	return [r / length, g / length, b / length];
}
