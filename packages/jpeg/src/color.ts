/**
 * Turns decoded coefficients into RGBA: inverse DCT per component, libjpeg's "fancy"
 * triangle-filter upsampling for 2:1 chroma (replication for other ratios), then grayscale,
 * YCbCr, RGB, CMYK or YCCK to RGB, with alpha opaque.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Component, Frame } from "./frame.js";

import { createScratch, inverseDCT } from "./idct.js";

/**
 * How the samples of a frame map to RGB, from the component count and `APP0`/`APP14`.
 * `"inverted-cmyk"` is how Adobe applications store CMYK, 255 meaning no ink, and `"ycck"`
 * stores the same inverted values with C, M and Y coded as YCbCr.
 */
export type ColorTransform = "gray" | "ycbcr" | "rgb" | "cmyk" | "inverted-cmyk" | "ycck";

/** `1 << 16`, the fixed-point unit of libjpeg's color tables. */
const ONE = 65536;

/** A 256-entry table of `entry(sample - 128)`, the shape of libjpeg's `jdcolor.c` tables. */
function chromaTable(entry: (x: number) => number): Int32Array {
	return Int32Array.from({ length: 256 }, (_, index) => entry(index - 128));
}

/** What Cr adds to Y for red, rounded as libjpeg rounds it. */
const CR_TO_RED = chromaTable((x) => (Math.round(1.402 * ONE) * x + ONE / 2) >> 16);
/** What Cb adds to Y for blue, rounded as libjpeg rounds it. */
const CB_TO_BLUE = chromaTable((x) => (Math.round(1.772 * ONE) * x + ONE / 2) >> 16);
/** Cr's share of green in 16-bit fixed point, summed with Cb's before rounding. */
const CR_TO_GREEN = chromaTable((x) => -Math.round(0.71414 * ONE) * x);
/** Cb's share of green in 16-bit fixed point, carrying the rounding half. */
const CB_TO_GREEN = chromaTable((x) => -Math.round(0.34414 * ONE) * x + ONE / 2);

/** An empty plane standing in for a component a converter expects. */
const EMPTY = new Uint8ClampedArray(0);

/**
 * The full-resolution RGBA pixels of a fully decoded frame.
 *
 * @param transform - How the components combine into RGB
 */
export function toRGBA(frame: Frame, transform: ColorTransform): Uint8ClampedArray {
	let planes = frame.components.map((component) =>
		upsample(frame, component, reconstruct(component)),
	);
	let output = new Uint8ClampedArray(frame.width * frame.height * 4);
	CONVERTERS[transform](planes, output);
	return output;
}

/** A component's samples at its own resolution, with the width of each row. */
interface Plane {
	samples: Uint8ClampedArray;
	stride: number;
}

/** Runs the inverse DCT over every block of `component` that holds image samples. */
function reconstruct(component: Component): Plane {
	let stride = component.blocksPerLine * 8;
	let samples = new Uint8ClampedArray(stride * component.blocksPerColumn * 8);
	let quantization = component.quantization ?? new Uint16Array(64);
	let scratch = createScratch();
	let rows = Math.ceil(component.height / 8);
	let columns = Math.ceil(component.width / 8);
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			let block = (row * component.blocksPerLine + column) * 64;
			let target = row * 8 * stride + column * 8;
			inverseDCT(component.coefficients, block, quantization, samples, target, stride, scratch);
		}
	}
	return { samples, stride };
}

/** The component's samples at image resolution, `frame.width` per row. */
function upsample(frame: Frame, component: Component, plane: Plane): Uint8ClampedArray {
	let scaleX = frame.maxHorizontal / component.horizontal;
	let scaleY = frame.maxVertical / component.vertical;
	let output = new Uint8ClampedArray(frame.width * frame.height);
	let fancy =
		(scaleX === 2 || scaleX === 1) && (scaleY === 2 || scaleY === 1) && scaleX * scaleY > 1;
	let sums = new Int32Array(component.width);
	let row = new Uint8ClampedArray(component.width * scaleX);
	for (let y = 0; y < frame.height; y++) {
		let sourceRow = Math.floor(y / scaleY);
		let start = sourceRow * plane.stride;
		if (!fancy) {
			replicate(plane.samples.subarray(start, start + component.width), scaleX, row);
		} else if (scaleY === 2) {
			blendRows(plane, component, sourceRow, (y & 1) === 0, sums);
			if (scaleX === 2) widenSums(sums, row);
			else
				for (let x = 0; x < sums.length; x++)
					row[x] = ((sums[x] ?? 0) + ((y & 1) === 0 ? 1 : 2)) >> 2;
		} else {
			widen(plane.samples.subarray(start, start + component.width), row);
		}
		output.set(row.subarray(0, frame.width), y * frame.width);
	}
	return output;
}

/** Repeats each sample `scale` times, for ratios libjpeg upsamples by replication. */
function replicate(source: Uint8ClampedArray, scale: number, target: Uint8ClampedArray): void {
	if (scale === 1) {
		target.set(source);
		return;
	}
	for (let x = 0; x < target.length; x++) target[x] = source[Math.floor(x / scale)] ?? 0;
}

/**
 * Three quarters of `sourceRow` plus a quarter of its nearer neighbor (above for the top
 * output row, below for the bottom), unrounded; rows past the edges repeat the edge row.
 */
function blendRows(
	plane: Plane,
	component: Component,
	sourceRow: number,
	top: boolean,
	sums: Int32Array,
): void {
	let neighborRow = Math.min(component.height - 1, Math.max(0, sourceRow + (top ? -1 : 1)));
	let current = sourceRow * plane.stride;
	let neighbor = neighborRow * plane.stride;
	for (let x = 0; x < sums.length; x++) {
		sums[x] = (plane.samples[current + x] ?? 0) * 3 + (plane.samples[neighbor + x] ?? 0);
	}
}

/** libjpeg's 2:1 horizontal triangle filter over one row of samples. */
function widen(source: Uint8ClampedArray, target: Uint8ClampedArray): void {
	let last = source.length - 1;
	for (let x = 0; x <= last; x++) {
		let value = (source[x] ?? 0) * 3;
		target[x * 2] = (value + (source[Math.max(0, x - 1)] ?? 0) + 1) >> 2;
		target[x * 2 + 1] = (value + (source[Math.min(last, x + 1)] ?? 0) + 2) >> 2;
	}
}

/** libjpeg's 2×2 triangle filter: the horizontal pass over vertically blended column sums. */
function widenSums(sums: Int32Array, target: Uint8ClampedArray): void {
	let last = sums.length - 1;
	for (let x = 0; x <= last; x++) {
		let value = (sums[x] ?? 0) * 3;
		target[x * 2] = (value + (sums[Math.max(0, x - 1)] ?? 0) + 8) >> 4;
		target[x * 2 + 1] = (value + (sums[Math.min(last, x + 1)] ?? 0) + 7) >> 4;
	}
}

/** Fills `output` with RGBA from per-component planes at image resolution. */
type Converter = (planes: Uint8ClampedArray[], output: Uint8ClampedArray) => void;

/** One converter per color transform. */
const CONVERTERS: Record<ColorTransform, Converter> = {
	gray: (planes, output) => {
		let gray = planes[0] ?? EMPTY;
		for (let index = 0; index < gray.length; index++) {
			let value = gray[index] ?? 0;
			let at = index * 4;
			output[at] = value;
			output[at + 1] = value;
			output[at + 2] = value;
			output[at + 3] = 255;
		}
	},
	rgb: (planes, output) => {
		let [red = EMPTY, green = EMPTY, blue = EMPTY] = planes;
		for (let index = 0; index < red.length; index++) {
			let at = index * 4;
			output[at] = red[index] ?? 0;
			output[at + 1] = green[index] ?? 0;
			output[at + 2] = blue[index] ?? 0;
			output[at + 3] = 255;
		}
	},
	ycbcr: (planes, output) => {
		let [luma = EMPTY, blue = EMPTY, red = EMPTY] = planes;
		for (let index = 0; index < luma.length; index++) {
			writeYCbCr(output, index * 4, luma[index] ?? 0, blue[index] ?? 0, red[index] ?? 0);
		}
	},
	cmyk: (planes, output) => {
		let inverted = planes.map((plane) => plane.map((value) => 255 - value));
		CONVERTERS["inverted-cmyk"](inverted, output);
	},
	"inverted-cmyk": (planes, output) => {
		let [cyan = EMPTY, magenta = EMPTY, yellow = EMPTY, black = EMPTY] = planes;
		for (let index = 0; index < cyan.length; index++) {
			let k = black[index] ?? 0;
			let at = index * 4;
			output[at] = ((cyan[index] ?? 0) * k) / 255;
			output[at + 1] = ((magenta[index] ?? 0) * k) / 255;
			output[at + 2] = ((yellow[index] ?? 0) * k) / 255;
			output[at + 3] = 255;
		}
	},
	ycck: (planes, output) => {
		let [luma = EMPTY, blue = EMPTY, red = EMPTY, black = EMPTY] = planes;
		for (let index = 0; index < luma.length; index++) {
			let at = index * 4;
			writeYCbCr(output, at, luma[index] ?? 0, blue[index] ?? 0, red[index] ?? 0);
			let k = black[index] ?? 0;
			output[at] = ((255 - (output[at] ?? 0)) * k) / 255;
			output[at + 1] = ((255 - (output[at + 1] ?? 0)) * k) / 255;
			output[at + 2] = ((255 - (output[at + 2] ?? 0)) * k) / 255;
		}
	},
};

/** Writes one opaque pixel converted from YCbCr with libjpeg's fixed-point tables. */
function writeYCbCr(
	output: Uint8ClampedArray,
	at: number,
	y: number,
	cb: number,
	cr: number,
): void {
	output[at] = y + (CR_TO_RED[cr] ?? 0);
	output[at + 1] = y + (((CB_TO_GREEN[cb] ?? 0) + (CR_TO_GREEN[cr] ?? 0)) >> 16);
	output[at + 2] = y + (CB_TO_BLUE[cb] ?? 0);
	output[at + 3] = 255;
}
