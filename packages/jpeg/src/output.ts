/**
 * Turns component samples into RGBA one row of MCUs at a time: each component keeps three MCU
 * rows of samples, enough for libjpeg's "fancy" triangle filter to see the row above and below,
 * and each image row is upsampled and converted to packed pixels as it is written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Component, Frame } from "./frame.js";

/**
 * How the samples of a frame map to RGB, from the component count and `APP0`/`APP14`.
 * `"inverted-cmyk"` is how Adobe applications store CMYK, 255 meaning no ink, and `"ycck"`
 * stores the same inverted values with C, M and Y coded as YCbCr.
 */
export type ColorTransform = "gray" | "ycbcr" | "rgb" | "cmyk" | "inverted-cmyk" | "ycck";

/** `1 << 16`, the fixed-point unit of libjpeg's color tables. */
const ONE = 65536;

/** The offset {@link CLAMP} adds, covering every sum a color conversion produces. */
const CLAMP_BIAS = 384;

/** `CLAMP[value + CLAMP_BIAS]` is `value` clamped to 0–255. */
const CLAMP = Uint8Array.from({ length: 1024 }, (_, index) =>
	Math.min(255, Math.max(0, index - CLAMP_BIAS)),
);

/** A 256-entry table of `entry(sample - 128)`, the shape of libjpeg's `jdcolor.c` tables. */
function chromaTable(entry: (x: number) => number): Int32Array {
	return Int32Array.from({ length: 256 }, (_, index) => entry(index - 128));
}

/** What Cr adds to Y for red, rounded as libjpeg rounds it, plus the clamp bias. */
const CR_TO_RED = chromaTable((x) => ((Math.round(1.402 * ONE) * x + ONE / 2) >> 16) + CLAMP_BIAS);
/** What Cb adds to Y for blue, rounded as libjpeg rounds it, plus the clamp bias. */
const CB_TO_BLUE = chromaTable((x) => ((Math.round(1.772 * ONE) * x + ONE / 2) >> 16) + CLAMP_BIAS);
/** Cr's share of green in 16-bit fixed point, summed with Cb's before rounding. */
const CR_TO_GREEN = chromaTable((x) => -Math.round(0.71414 * ONE) * x);
/** Cb's share of green in 16-bit fixed point, carrying the rounding half and the clamp bias. */
const CB_TO_GREEN = chromaTable((x) => -Math.round(0.34414 * ONE) * x + ONE / 2 + CLAMP_BIAS * ONE);

/** libjpeg's YCbCr factors in 16-bit fixed point, for the fused path that computes them inline. */
const RED_CR = Math.round(1.402 * ONE);
const GREEN_CB = -Math.round(0.34414 * ONE);
const GREEN_CR = -Math.round(0.71414 * ONE);
const BLUE_CB = Math.round(1.772 * ONE);
/** The rounding half of a 16-bit fixed-point product. */
const HALF = ONE / 2;

/** Whether a `Uint32Array` stores its low byte first, so red is the low byte of a pixel. */
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/** Already at image resolution. */
const UPSAMPLE_NONE = 0;
/** libjpeg's triangle filter, 2:1 across. */
const UPSAMPLE_WIDE = 1;
/** libjpeg's triangle filter, 2:1 both ways. */
const UPSAMPLE_WIDE_TALL = 2;
/** libjpeg's triangle filter, 2:1 down. */
const UPSAMPLE_TALL = 3;
/** Each sample repeated, for every other ratio. */
const UPSAMPLE_REPLICATE = 4;

/** How a component's samples reach image resolution. */
type Upsampling =
	| typeof UPSAMPLE_NONE
	| typeof UPSAMPLE_WIDE
	| typeof UPSAMPLE_WIDE_TALL
	| typeof UPSAMPLE_TALL
	| typeof UPSAMPLE_REPLICATE;

/** One component's recent samples and how they reach image resolution. */
export interface OutputPlane {
	component: Component;
	/** Three MCU rows of samples; MCU row `r` lives in slot `r % 3`. */
	samples: Uint8ClampedArray;
	/** Samples per line, whole blocks across. */
	stride: number;
	/** Lines per MCU row, 8 per block down. */
	lines: number;
	/** The dequantization table in natural order, as the inverse DCT multiplies it. */
	quantization: Int32Array;
	upsampling: Upsampling;
	scaleX: number;
	scaleY: number;
	/** One image-resolution row, for components that are upsampled. */
	row: Uint8ClampedArray;
	/** One row of vertically blended samples, for the filters that blend rows. */
	sums: Int32Array;
}

/** Everything the output stage keeps between MCU rows. */
export interface Output {
	width: number;
	height: number;
	/** Image rows per MCU row. */
	mcuHeight: number;
	planes: OutputPlane[];
	transform: ColorTransform;
	/** Whether CMYK and YCCK rows are written as C, M, Y, K ink (0 none, 255 full) instead of RGB. */
	ink: boolean;
	/** The inverse DCT's workspace. */
	workspace: Int32Array;
	/**
	 * Whether rows take the fused path for the most common layout: YCbCr with chroma at half
	 * resolution both ways, upsampled and converted in one pass on a little-endian machine.
	 */
	fused: boolean;
	/** Per component, the samples and offset of the current image row. */
	sources: Uint8ClampedArray[];
	offsets: Int32Array;
}

/**
 * The output stage for `frame`, with sample memory for three MCU rows per component; `ink`
 * writes a four-component frame's samples as ink for a conversion through its ICC profile.
 */
export function createOutput(frame: Frame, transform: ColorTransform, ink = false): Output {
	let planes = frame.components.map((component): OutputPlane => {
		let stride = component.blocksPerLine * 8;
		let lines = component.vertical * 8;
		let scaleX = frame.maxHorizontal / component.horizontal;
		let scaleY = frame.maxVertical / component.vertical;
		let quantization = Int32Array.from(component.quantization ?? new Uint16Array(64));
		return {
			component,
			samples: new Uint8ClampedArray(stride * lines * 3),
			stride,
			lines,
			quantization,
			upsampling: upsampling(scaleX, scaleY, component.width),
			scaleX,
			scaleY,
			row: new Uint8ClampedArray(component.width * scaleX + 1),
			sums: new Int32Array(component.width),
		};
	});
	let [luma, blue, red] = planes;
	let fused =
		LITTLE_ENDIAN &&
		transform === "ycbcr" &&
		luma?.upsampling === UPSAMPLE_NONE &&
		blue?.upsampling === UPSAMPLE_WIDE_TALL &&
		red?.upsampling === UPSAMPLE_WIDE_TALL &&
		blue.stride === red.stride &&
		blue.component.height === red.component.height &&
		blue.component.width === red.component.width;
	return {
		width: frame.width,
		height: frame.height,
		mcuHeight: frame.maxVertical * 8,
		fused,
		planes,
		transform,
		ink,
		workspace: new Int32Array(64),
		sources: planes.map((plane) => plane.samples),
		offsets: new Int32Array(planes.length),
	};
}

/**
 * The filter libjpeg's default decode uses for a component scaled by `scaleX` × `scaleY`:
 * a component one or two samples wide is doubled across by replication, as libjpeg does.
 */
function upsampling(scaleX: number, scaleY: number, width: number): Upsampling {
	if (scaleX === 1 && scaleY === 1) return UPSAMPLE_NONE;
	if (scaleX === 2 && width <= 2 && scaleY <= 2) return UPSAMPLE_REPLICATE;
	if (scaleX === 2 && scaleY === 1) return UPSAMPLE_WIDE;
	if (scaleX === 2 && scaleY === 2) return UPSAMPLE_WIDE_TALL;
	if (scaleX === 1 && scaleY === 2) return UPSAMPLE_TALL;
	return UPSAMPLE_REPLICATE;
}

/** The offset in `plane.samples` of component line `line`, wherever its MCU row's slot is. */
function lineOffset(plane: OutputPlane, line: number): number {
	return (line % (plane.lines * 3)) * plane.stride;
}

/** The offset in `plane.samples` where block row `blockRow` of MCU row `mcuRow` starts. */
export function slotOffset(plane: OutputPlane, mcuRow: number, blockRow: number): number {
	return ((mcuRow % 3) * plane.lines + blockRow * 8) * plane.stride;
}

/**
 * Writes the image rows of MCU row `mcuRow` into `target`, whose first row is image row
 * `targetRow`. Every component's samples for the MCU rows before and after must be in place,
 * except past the image's last row, which repeats its edge as libjpeg does.
 *
 * @returns The image rows written
 */
export function writeRows(
	output: Output,
	mcuRow: number,
	target: Uint8ClampedArray,
	target32: Uint32Array,
	targetRow: number,
): number {
	let first = mcuRow * output.mcuHeight;
	let last = Math.min(output.height, first + output.mcuHeight);
	let width = output.width;
	let [luma, blue, red] = output.planes;
	if (output.fused && luma && blue && red) {
		for (let y = first; y < last; y++) {
			let line = y >> 1;
			let neighbor = Math.min(
				blue.component.height - 1,
				Math.max(0, line + ((y & 1) === 0 ? -1 : 1)),
			);
			ycbcr420Row(
				luma.samples,
				lineOffset(luma, y),
				blue.samples,
				red.samples,
				lineOffset(blue, line),
				lineOffset(blue, neighbor),
				blue.component.width,
				target32,
				(y - targetRow) * width,
				width,
			);
		}
		return last - first;
	}
	for (let y = first; y < last; y++) {
		for (let index = 0; index < output.planes.length; index++) {
			let plane = output.planes[index];
			if (plane) prepareRow(output, index, plane, y);
		}
		convertRow(output, target, target32, (y - targetRow) * width);
	}
	return last - first;
}

/** Points `sources[index]` and `offsets[index]` at component `index`'s samples for image row `y`. */
function prepareRow(output: Output, index: number, plane: OutputPlane, y: number): void {
	let { component, upsampling: mode } = plane;
	let line = mode === UPSAMPLE_REPLICATE ? Math.floor(y / plane.scaleY) : y;
	if (mode === UPSAMPLE_WIDE_TALL || mode === UPSAMPLE_TALL) line = y >> 1;
	let start = lineOffset(plane, line);
	if (mode === UPSAMPLE_NONE) {
		output.sources[index] = plane.samples;
		output.offsets[index] = start;
		return;
	}
	output.sources[index] = plane.row;
	output.offsets[index] = 0;
	if (mode === UPSAMPLE_WIDE) return widen(plane.samples, start, component.width, plane.row);
	if (mode === UPSAMPLE_REPLICATE) return replicate(plane.samples, start, plane.scaleX, plane.row);
	let top = (y & 1) === 0;
	let neighborLine = Math.min(component.height - 1, Math.max(0, line + (top ? -1 : 1)));
	blendRows(plane, start, lineOffset(plane, neighborLine));
	if (mode === UPSAMPLE_WIDE_TALL) return widenSums(plane.sums, plane.row);
	let bias = top ? 1 : 2;
	let sums = plane.sums;
	let row = plane.row;
	for (let x = 0; x < sums.length; x++) row[x] = ((sums[x] ?? 0) + bias) >> 2;
}

/** Repeats each sample `scale` times, for ratios libjpeg upsamples by replication. */
function replicate(
	samples: Uint8ClampedArray,
	start: number,
	scale: number,
	target: Uint8ClampedArray,
): void {
	for (let x = 0; x < target.length; x++) target[x] = samples[start + Math.floor(x / scale)] ?? 0;
}

/** Three quarters of the line at `current` plus a quarter of the one at `neighbor`, unrounded. */
function blendRows(plane: OutputPlane, current: number, neighbor: number): void {
	let samples = plane.samples;
	let sums = plane.sums;
	for (let x = 0; x < sums.length; x++) {
		sums[x] = (samples[current + x] ?? 0) * 3 + (samples[neighbor + x] ?? 0);
	}
}

/** libjpeg's 2:1 horizontal triangle filter over one line of `width` samples. */
function widen(
	samples: Uint8ClampedArray,
	start: number,
	width: number,
	target: Uint8ClampedArray,
): void {
	let last = start + width - 1;
	let previous = samples[start] ?? 0;
	let out = 0;
	for (let x = start; x <= last; x++) {
		let current = samples[x] ?? 0;
		let next = x < last ? (samples[x + 1] ?? 0) : current;
		let value = current * 3;
		target[out] = (value + previous + 1) >> 2;
		target[out + 1] = (value + next + 2) >> 2;
		out += 2;
		previous = current;
	}
}

/** libjpeg's 2×2 triangle filter: the horizontal pass over vertically blended column sums. */
function widenSums(sums: Int32Array, target: Uint8ClampedArray): void {
	let last = sums.length - 1;
	let previous = sums[0] ?? 0;
	let out = 0;
	for (let x = 0; x <= last; x++) {
		let current = sums[x] ?? 0;
		let next = x < last ? (sums[x + 1] ?? 0) : current;
		let value = current * 3;
		target[out] = (value + previous + 8) >> 4;
		target[out + 1] = (value + next + 7) >> 4;
		out += 2;
		previous = current;
	}
}

/** Converts the prepared component rows into one row of opaque pixels at `at` in `target`. */
function convertRow(
	output: Output,
	target: Uint8ClampedArray,
	target32: Uint32Array,
	at: number,
): void {
	let { sources, offsets, width, transform } = output;
	let first = sources[0] ?? target;
	let firstOffset = offsets[0] ?? 0;
	if (transform === "gray") return grayRow(first, firstOffset, target, target32, at, width);
	if (transform === "ycbcr" && LITTLE_ENDIAN) {
		return ycbcrRow(
			first,
			firstOffset,
			sources[1] ?? first,
			offsets[1] ?? 0,
			sources[2] ?? first,
			offsets[2] ?? 0,
			target32,
			at,
			width,
		);
	}
	otherRow(output, target, at * 4);
}

/** One row of gray pixels, written four bytes at a time. */
function grayRow(
	gray: Uint8ClampedArray,
	start: number,
	target: Uint8ClampedArray,
	target32: Uint32Array,
	at: number,
	width: number,
): void {
	if (!LITTLE_ENDIAN) {
		for (let x = 0; x < width; x++)
			target.fill(gray[start + x] ?? 0, (at + x) * 4, (at + x) * 4 + 3);
		for (let x = 0; x < width; x++) target[(at + x) * 4 + 3] = 255;
		return;
	}
	for (let x = 0; x < width; x++)
		target32[at + x] = 0xff000000 | ((gray[start + x] ?? 0) * 0x010101);
}

/** One row of YCbCr converted with libjpeg's fixed-point tables, four bytes per pixel. */
function ycbcrRow(
	luma: Uint8ClampedArray,
	lumaStart: number,
	blue: Uint8ClampedArray,
	blueStart: number,
	red: Uint8ClampedArray,
	redStart: number,
	target32: Uint32Array,
	at: number,
	width: number,
): void {
	for (let x = 0; x < width; x++) {
		let y = luma[lumaStart + x] as number;
		let cb = blue[blueStart + x] as number;
		let cr = red[redStart + x] as number;
		let r = CLAMP[y + (CR_TO_RED[cr] as number)] ?? 0;
		let g = CLAMP[y + (((CB_TO_GREEN[cb] as number) + (CR_TO_GREEN[cr] as number)) >> 16)] ?? 0;
		let b = CLAMP[y + (CB_TO_BLUE[cb] as number)] ?? 0;
		target32[at + x] = 0xff000000 | (b << 16) | (g << 8) | r;
	}
}

/**
 * One row of 4:2:0 YCbCr: libjpeg's 2×2 triangle filter over the chroma lines at `current`
 * and `neighbor`, converted with the luma line at `lumaStart` into packed pixels as it goes,
 * so the upsampled chroma is never stored. Pixels match the separate passes exactly.
 */
function ycbcr420Row(
	luma: Uint8ClampedArray,
	lumaStart: number,
	blue: Uint8ClampedArray,
	red: Uint8ClampedArray,
	current: number,
	neighbor: number,
	chromaWidth: number,
	target32: Uint32Array,
	at: number,
	width: number,
): void {
	let blueThis = (blue[current] as number) * 3 + (blue[neighbor] as number);
	let redThis = (red[current] as number) * 3 + (red[neighbor] as number);
	let bluePrevious = blueThis;
	let redPrevious = redThis;
	let lastChroma = chromaWidth - 1;
	for (let x = 0; x <= lastChroma; x++) {
		let blueNext = blueThis;
		let redNext = redThis;
		if (x < lastChroma) {
			blueNext = (blue[current + x + 1] as number) * 3 + (blue[neighbor + x + 1] as number);
			redNext = (red[current + x + 1] as number) * 3 + (red[neighbor + x + 1] as number);
		}
		let pixel = x * 2;
		let cb = ((blueThis * 3 + bluePrevious + 8) >> 4) - 128;
		let cr = ((redThis * 3 + redPrevious + 8) >> 4) - 128;
		let y = (luma[lumaStart + pixel] as number) + CLAMP_BIAS;
		let red8 = CLAMP[y + ((RED_CR * cr + HALF) >> 16)] as number;
		let green8 = CLAMP[y + ((GREEN_CB * cb + GREEN_CR * cr + HALF) >> 16)] as number;
		let blue8 = CLAMP[y + ((BLUE_CB * cb + HALF) >> 16)] as number;
		target32[at + pixel] = 0xff000000 | (blue8 << 16) | (green8 << 8) | red8;
		if (pixel + 1 < width) {
			cb = ((blueThis * 3 + blueNext + 7) >> 4) - 128;
			cr = ((redThis * 3 + redNext + 7) >> 4) - 128;
			y = (luma[lumaStart + pixel + 1] as number) + CLAMP_BIAS;
			red8 = CLAMP[y + ((RED_CR * cr + HALF) >> 16)] as number;
			green8 = CLAMP[y + ((GREEN_CB * cb + GREEN_CR * cr + HALF) >> 16)] as number;
			blue8 = CLAMP[y + ((BLUE_CB * cb + HALF) >> 16)] as number;
			target32[at + pixel + 1] = 0xff000000 | (blue8 << 16) | (green8 << 8) | red8;
		}
		bluePrevious = blueThis;
		redPrevious = redThis;
		blueThis = blueNext;
		redThis = redNext;
	}
}

/** RGB, CMYK and YCCK rows, and YCbCr on a big-endian machine, written a byte at a time. */
function otherRow(output: Output, target: Uint8ClampedArray, start: number): void {
	let { sources, offsets, width, transform } = output;
	let [s0, s1 = s0, s2 = s0, s3 = s0] = sources;
	if (!s0) return;
	let [o0 = 0, o1 = 0, o2 = 0, o3 = 0] = offsets;
	for (let x = 0; x < width; x++) {
		let at = start + x * 4;
		let a = s0[o0 + x] ?? 0;
		let b = s1?.[o1 + x] ?? 0;
		let c = s2?.[o2 + x] ?? 0;
		target[at + 3] = 255;
		if (transform === "rgb") {
			target[at] = a;
			target[at + 1] = b;
			target[at + 2] = c;
			continue;
		}
		if (transform === "ycbcr" || transform === "ycck") {
			let y = a;
			a = CLAMP[y + (CR_TO_RED[c] ?? 0)] ?? 0;
			let green = CLAMP[y + (((CB_TO_GREEN[b] ?? 0) + (CR_TO_GREEN[c] ?? 0)) >> 16)] ?? 0;
			c = CLAMP[y + (CB_TO_BLUE[b] ?? 0)] ?? 0;
			b = green;
		}
		if (transform === "ycbcr") {
			target[at] = a;
			target[at + 1] = b;
			target[at + 2] = c;
			continue;
		}
		let k = s3?.[o3 + x] ?? 0;
		let inverted = transform === "cmyk";
		if (inverted) k = 255 - k;
		if (transform === "ycck" || inverted) {
			a = 255 - a;
			b = 255 - b;
			c = 255 - c;
		}
		if (output.ink) {
			target[at] = 255 - a;
			target[at + 1] = 255 - b;
			target[at + 2] = 255 - c;
			target[at + 3] = 255 - k;
			continue;
		}
		target[at] = (a * k) / 255;
		target[at + 1] = (b * k) / 255;
		target[at + 2] = (c * k) / 255;
	}
}
