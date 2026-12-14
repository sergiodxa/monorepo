/**
 * Turns a profile's pipeline into a per-pixel conversion to 8-bit sRGB, precomputed so a pixel
 * costs lookups and a few multiplies: per-channel input tables and one matrix for matrix
 * profiles, a byte table for gray, and a device-to-sRGB grid interpolated for LUT profiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Pipeline } from "./pipeline.js";

import {
	D50,
	ENCODE_STEPS,
	apply,
	decodeSRGB,
	encodeSRGB,
	encodeTable,
	fromD50ToLinearSRGB,
	invert,
	labInverse,
	multiply,
	xyzToLab,
} from "./math.js";
import { grayLuminance } from "./pipeline.js";

/** Grid nodes per input for a three-input LUT profile, as lcms2 picks for 8-bit RGB. */
const GRID_3 = 33;

/** Grid nodes per input for a four-input LUT profile, as lcms2 picks for 8-bit CMYK. */
const GRID_4 = 17;

/** How far a colorant or curve may stray from sRGB's and still count as sRGB. */
const SRGB_TOLERANCE = 0.002;

/**
 * Converts RGBA bytes `start` to `end` in place. RGB and gray keep alpha; CMYK reads the four
 * bytes as ink, 0 none to 255 full, and writes opaque RGB.
 */
export interface Converter {
	(pixels: Uint8ClampedArray, start: number, end: number): void;
}

/** The conversion `pipeline` describes. */
export function createConverter(pipeline: Pipeline): Converter {
	if (pipeline.kind === "matrix") return matrixConverter(pipeline.curves, pipeline.matrix);
	if (pipeline.kind === "gray") {
		let table = new Uint8Array(256);
		for (let value = 0; value < 256; value++) {
			table[value] = Math.round(encodeSRGB(grayLuminance(pipeline, value / 255)) * 255);
		}
		return channelTable(table);
	}
	let { channels, lut } = pipeline;
	if (channels === 1) {
		let toSRGB = fromD50ToLinearSRGB();
		let table = new Uint8Array(256);
		let pre = lut.pre[0] ?? ((x: number) => x);
		for (let value = 0; value < 256; value++) {
			let linear = apply(toSRGB, lut.evaluate([pre(value / 255)]));
			table[value] = Math.round(encodeSRGB(linear[1] ?? 0) * 255);
		}
		return channelTable(table);
	}
	let points = gridPoints(lut.points, channels === 3 ? GRID_3 : GRID_4);
	let nodes = points ** channels;
	let grid = new Float32Array(nodes * 3);
	let input = new Float64Array(channels);
	for (let node = 0; node < nodes; node++) {
		let rest = node;
		for (let c = channels - 1; c >= 0; c--) {
			input[c] = (rest % points) / (points - 1);
			rest = Math.floor(rest / points);
		}
		let [x = 0, y = 0, z = 0] = lut.evaluate(input);
		grid.set(xyzToLab(x, y, z), node * 3);
	}
	let located = cells(lut.pre, points);
	let output = labOutput();
	return channels === 3
		? grid3Converter(grid, points, located, output)
		: grid4Converter(grid, points, located, output);
}

/**
 * Grid nodes per input: a multiple of the profile's own cells up to `most`, so every node of the
 * profile's table is a node of the grid and the grid reproduces the profile's values there.
 */
function gridPoints(profile: number, most: number): number {
	if (profile < 2 || profile > most) return most;
	return (profile - 1) * Math.floor((most - 1) / (profile - 1)) + 1;
}

/**
 * Whether converting through `pipeline` changes nothing: sRGB's colorants and transfer curve,
 * or a gray profile whose curve is sRGB's.
 */
export function isSRGBPipeline(pipeline: Pipeline): boolean {
	if (pipeline.kind === "lut") return false;
	if (pipeline.kind === "gray") return !pipeline.lab && isSRGBCurve(pipeline.curve);
	let colorants = invert(fromD50ToLinearSRGB());
	if (!colorants) return false;
	let close = pipeline.matrix.every(
		(value, index) => Math.abs(value - (colorants[index] ?? 0)) <= SRGB_TOLERANCE,
	);
	return close && pipeline.curves.every(isSRGBCurve);
}

/** Whether `curve` follows sRGB's transfer function within the tolerance. */
function isSRGBCurve(curve: (x: number) => number): boolean {
	for (let step = 0; step <= 32; step++) {
		let x = step / 32;
		if (Math.abs(curve(x) - decodeSRGB(x)) > SRGB_TOLERANCE) return false;
	}
	return true;
}

/** Linear light through `matrix` then the sRGB encode table. */
function matrixConverter(curves: ((x: number) => number)[], matrix: number[]): Converter {
	let linear = new Float32Array(768);
	for (let c = 0; c < 3; c++) {
		let curve = curves[c] ?? ((x: number) => x);
		for (let value = 0; value < 256; value++) linear[c * 256 + value] = curve(value / 255);
	}
	let [m0 = 0, m1 = 0, m2 = 0, m3 = 0, m4 = 0, m5 = 0, m6 = 0, m7 = 0, m8 = 0] = multiply(
		fromD50ToLinearSRGB(),
		matrix,
	);
	let encode = encodeTable();
	let top = ENCODE_STEPS - 1;
	let index = (value: number) => {
		let at = (value * top + 0.5) | 0;
		if (at < 0) return 0;
		return at > top ? top : at;
	};
	return (pixels, start, end) => {
		for (let at = start; at < end; at += 4) {
			let r = linear[pixels[at] ?? 0] ?? 0;
			let g = linear[256 + (pixels[at + 1] ?? 0)] ?? 0;
			let b = linear[512 + (pixels[at + 2] ?? 0)] ?? 0;
			pixels[at] = encode[index(m0 * r + m1 * g + m2 * b)] ?? 0;
			pixels[at + 1] = encode[index(m3 * r + m4 * g + m5 * b)] ?? 0;
			pixels[at + 2] = encode[index(m6 * r + m7 * g + m8 * b)] ?? 0;
		}
	};
}

/** The same byte table on red, green and blue, alpha kept. */
function channelTable(table: Uint8Array): Converter {
	return (pixels, start, end) => {
		for (let at = start; at < end; at += 4) {
			pixels[at] = table[pixels[at] ?? 0] ?? 0;
			pixels[at + 1] = table[pixels[at + 1] ?? 0] ?? 0;
			pixels[at + 2] = table[pixels[at + 2] ?? 0] ?? 0;
		}
	};
}

/** Where each byte of each channel lands in the grid, after the channel's input curve. */
interface Cells {
	/** The cell's first node per channel and byte, at `channel * 256 + byte`. */
	index: Int32Array;
	/** The position within that cell, 0–1. */
	fraction: Float32Array;
}

/** Each channel's bytes through its input curve and located in a grid of `points` per input. */
function cells(curves: ((x: number) => number)[], points: number): Cells {
	let index = new Int32Array(curves.length * 256);
	let fraction = new Float32Array(curves.length * 256);
	curves.forEach((curve, channel) => {
		for (let value = 0; value < 256; value++) {
			let position = curve(value / 255) * (points - 1);
			let cell = Math.max(0, Math.min(Math.floor(position), points - 2));
			index[channel * 256 + value] = cell;
			fraction[channel * 256 + value] = position - cell;
		}
	});
	return { index, fraction };
}

/**
 * Tetrahedral interpolation in the cell at `corner`: steps along the inputs in order of
 * decreasing fraction, each step from one cell corner to the next, written to `out`.
 */
function tetrahedral(
	grid: Float32Array,
	corner: number,
	fx: number,
	fy: number,
	fz: number,
	sx: number,
	sy: number,
	sz: number,
	out: Float32Array,
): void {
	if (fx >= fy) {
		if (fy >= fz) walk(grid, corner, sx, sy, sz, fx, fy, fz, out);
		else if (fx >= fz) walk(grid, corner, sx, sz, sy, fx, fz, fy, out);
		else walk(grid, corner, sz, sx, sy, fz, fx, fy, out);
	} else if (fx >= fz) walk(grid, corner, sy, sx, sz, fy, fx, fz, out);
	else if (fy >= fz) walk(grid, corner, sy, sz, sx, fy, fz, fx, out);
	else walk(grid, corner, sz, sy, sx, fz, fy, fx, out);
}

/** One tetrahedron's walk: strides and fractions already ordered by decreasing fraction. */
function walk(
	grid: Float32Array,
	corner: number,
	s1: number,
	s2: number,
	s3: number,
	f1: number,
	f2: number,
	f3: number,
	out: Float32Array,
): void {
	let b = corner + s1;
	let c = b + s2;
	let d = c + s3;
	for (let k = 0; k < 3; k++) {
		let v0 = grid[corner + k] ?? 0;
		let v1 = grid[b + k] ?? 0;
		let v2 = grid[c + k] ?? 0;
		out[k] = v0 + (v1 - v0) * f1 + (v2 - v1) * f2 + ((grid[d + k] ?? 0) - v2) * f3;
	}
}

/** Writes a CIELAB value as an 8-bit sRGB pixel. */
interface LabOutput {
	(pixels: Uint8ClampedArray, at: number, lab: Float32Array): void;
}

/**
 * CIELAB to XYZ, to linear sRGB, then through the encode table. Grids hold CIELAB because LUT
 * profiles interpolate in it, so a grid node between a profile's own nodes stays where the
 * profile puts it, out-of-gamut nodes included.
 */
function labOutput(): LabOutput {
	let [m0 = 0, m1 = 0, m2 = 0, m3 = 0, m4 = 0, m5 = 0, m6 = 0, m7 = 0, m8 = 0] = multiply(
		fromD50ToLinearSRGB(),
		[D50[0] ?? 1, 0, 0, 0, D50[1] ?? 1, 0, 0, 0, D50[2] ?? 1],
	);
	let encode = encodeTable();
	let top = ENCODE_STEPS - 1;
	let index = (value: number) => {
		let at = (value * top + 0.5) | 0;
		if (at < 0) return 0;
		return at > top ? top : at;
	};
	return (pixels, at, lab) => {
		let fy = ((lab[0] ?? 0) + 16) / 116;
		let x = labInverse(fy + (lab[1] ?? 0) / 500);
		let y = labInverse(fy);
		let z = labInverse(fy - (lab[2] ?? 0) / 200);
		pixels[at] = encode[index(m0 * x + m1 * y + m2 * z)] ?? 0;
		pixels[at + 1] = encode[index(m3 * x + m4 * y + m5 * z)] ?? 0;
		pixels[at + 2] = encode[index(m6 * x + m7 * y + m8 * z)] ?? 0;
	};
}

/** RGB through a three-input grid of `points` nodes per input. */
function grid3Converter(
	grid: Float32Array,
	points: number,
	{ index, fraction }: Cells,
	output: LabOutput,
): Converter {
	let sz = 3;
	let sy = points * 3;
	let sx = points * points * 3;
	let out = new Float32Array(3);
	return (pixels, start, end) => {
		for (let at = start; at < end; at += 4) {
			let r = pixels[at] ?? 0;
			let g = 256 + (pixels[at + 1] ?? 0);
			let b = 512 + (pixels[at + 2] ?? 0);
			let corner = (index[r] ?? 0) * sx + (index[g] ?? 0) * sy + (index[b] ?? 0) * sz;
			tetrahedral(
				grid,
				corner,
				fraction[r] ?? 0,
				fraction[g] ?? 0,
				fraction[b] ?? 0,
				sx,
				sy,
				sz,
				out,
			);
			output(pixels, at, out);
		}
	};
}

/**
 * CMYK ink through a four-input grid: tetrahedral over magenta, yellow and black in the two
 * cyan planes around the pixel, then linear between them, as lcms2 interpolates four inputs.
 */
function grid4Converter(
	grid: Float32Array,
	points: number,
	{ index, fraction }: Cells,
	output: LabOutput,
): Converter {
	let sk = 3;
	let sy = points * 3;
	let sm = points * points * 3;
	let sc = points * points * points * 3;
	let low = new Float32Array(3);
	let high = new Float32Array(3);
	return (pixels, start, end) => {
		for (let at = start; at < end; at += 4) {
			let c = pixels[at] ?? 0;
			let m = 256 + (pixels[at + 1] ?? 0);
			let y = 512 + (pixels[at + 2] ?? 0);
			let k = 768 + (pixels[at + 3] ?? 0);
			let corner =
				(index[c] ?? 0) * sc + (index[m] ?? 0) * sm + (index[y] ?? 0) * sy + (index[k] ?? 0) * sk;
			let fm = fraction[m] ?? 0;
			let fy = fraction[y] ?? 0;
			let fk = fraction[k] ?? 0;
			tetrahedral(grid, corner, fm, fy, fk, sm, sy, sk, low);
			tetrahedral(grid, corner + sc, fm, fy, fk, sm, sy, sk, high);
			let fc = fraction[c] ?? 0;
			for (let channel = 0; channel < 3; channel++) {
				let from = low[channel] ?? 0;
				low[channel] = from + ((high[channel] ?? 0) - from) * fc;
			}
			output(pixels, at, low);
			pixels[at + 3] = 255;
		}
	};
}
