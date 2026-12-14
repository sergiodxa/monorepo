/**
 * Reads an `A2B0`/`A2B1` tag — `mft1` (8-bit), `mft2` (16-bit) or `mAB ` — into its input curves
 * and one function from their outputs to XYZ relative to D50, decoding PCS values as each type
 * encodes them: `mft2` Lab in the v2 encoding, `mft1` and `mAB ` Lab in the v4 one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ImageError } from "../../image.js";

import type { Clut } from "./clut.js";
import type { Curve } from "./curves.js";

import { createClut, createScratch, interpolate, nodeCount } from "./clut.js";
import { clamp, readCurve, sampled } from "./curves.js";
import { corrupt, s15, signature, u16, u32, u8, unsupported } from "./icc.js";
import { labToXYZ } from "./math.js";

/** The most nodes a profile's table may hold, bounding the memory a forged grid asks for. */
const MAX_NODES = 1 << 22;

/**
 * A LUT split where a converter can precompute it: the per-channel input curves, then the rest
 * of the pipeline from curve outputs (0–1) to XYZ relative to D50.
 */
export interface Lut {
	pre: Curve[];
	/** Nodes per input of the LUT's table, the most of any input; 2 when it has none. */
	points: number;
	/** The pipeline after `pre`, from its outputs to XYZ relative to D50. */
	evaluate(curved: ArrayLike<number>): number[];
}

/** How the PCS values a LUT writes are encoded. */
type Encoding = "lab-v2" | "lab-v4" | "xyz";

/** The stages of a LUT, each optional, applied in this order. */
interface Stages {
	inputs: number;
	pre: Curve[] | undefined;
	clut: Clut | undefined;
	middle: Curve[] | undefined;
	matrix: number[] | undefined;
	post: Curve[] | undefined;
}

/**
 * The device-to-XYZ function an `A2Bx` tag describes, for a profile of `channels` device
 * channels and connection space `pcs` (`XYZ ` or `Lab `).
 */
export function readLut(tag: Uint8Array, channels: number, pcs: string): Result<Lut, ImageError> {
	let type = signature(tag, 0);
	let lab = pcs === "Lab ";
	let stages: Result<Stages, ImageError>;
	let encoding: Encoding;
	if (type === "mft2") {
		stages = readLutN(tag, 2);
		encoding = lab ? "lab-v2" : "xyz";
	} else if (type === "mft1") {
		stages = readLutN(tag, 1);
		encoding = lab ? "lab-v4" : "xyz";
	} else if (type === "mAB ") {
		stages = readLutAtoB(tag);
		encoding = lab ? "lab-v4" : "xyz";
	} else {
		return unsupported(`The ICC LUT type "${type}" is unknown`);
	}
	if (isFailure(stages)) return stages;
	if (stages.data.inputs !== channels) {
		return corrupt(`The ICC LUT takes ${stages.data.inputs} channels, the profile has ${channels}`);
	}
	return success(evaluator(stages.data, encoding));
}

/** Reads `mft1` (`bytes` 1) or `mft2` (`bytes` 2): input tables, a table, output tables. */
function readLutN(tag: Uint8Array, bytes: 1 | 2): Result<Stages, ImageError> {
	let inputs = u8(tag, 8);
	let outputs = u8(tag, 9);
	let points = u8(tag, 10);
	if (inputs < 1 || inputs > 15 || outputs !== 3 || points < 2) {
		return corrupt(`An ICC LUT declares ${inputs} inputs, ${outputs} outputs, ${points} points`);
	}
	let inputEntries = bytes === 1 ? 256 : u16(tag, 48);
	let outputEntries = bytes === 1 ? 256 : u16(tag, 50);
	let grid = Array.from({ length: inputs }, () => points);
	let nodes = nodeCount(grid);
	if (nodes > MAX_NODES || inputEntries < 2 || outputEntries < 2) {
		return corrupt("An ICC LUT's tables are too large or too small");
	}
	let start = bytes === 1 ? 48 : 52;
	let clutStart = start + inputs * inputEntries * bytes;
	let outputStart = clutStart + nodes * outputs * bytes;
	if (outputStart + outputs * outputEntries * bytes > tag.length) {
		return corrupt("An ICC LUT's tables run past its tag");
	}
	let read = bytes === 1 ? (at: number) => u8(tag, at) / 255 : (at: number) => u16(tag, at) / 65535;
	let tables = (offset: number, count: number, entries: number) =>
		Array.from({ length: count }, (_, channel) => {
			let table = new Float32Array(entries);
			for (let index = 0; index < entries; index++) {
				table[index] = read(offset + (channel * entries + index) * bytes);
			}
			return sampled(table);
		});
	let data = new Float32Array(nodes * outputs);
	for (let index = 0; index < data.length; index++) data[index] = read(clutStart + index * bytes);
	return success({
		inputs,
		pre: tables(start, inputs, inputEntries),
		clut: createClut(grid, outputs, data),
		middle: undefined,
		matrix: undefined,
		post: tables(outputStart, outputs, outputEntries),
	});
}

/** Reads `mAB `: A curves, a table, M curves, a matrix and B curves, each but B optional. */
function readLutAtoB(tag: Uint8Array): Result<Stages, ImageError> {
	let inputs = u8(tag, 8);
	let outputs = u8(tag, 9);
	if (inputs < 1 || inputs > 15 || outputs !== 3) {
		return corrupt(`An ICC mAB declares ${inputs} inputs and ${outputs} outputs`);
	}
	let [b, matrixAt, m, clutAt, a] = [12, 16, 20, 24, 28].map((offset) => u32(tag, offset));
	if (!b) return corrupt("An ICC mAB has no B curves");
	let post = readCurves(tag, b, outputs);
	if (isFailure(post)) return post;
	let middle = m ? readCurves(tag, m, outputs) : success(undefined);
	if (isFailure(middle)) return middle;
	let pre = a ? readCurves(tag, a, inputs) : success(undefined);
	if (isFailure(pre)) return pre;
	let clut = clutAt ? readAtoBClut(tag, clutAt, inputs, outputs) : success(undefined);
	if (isFailure(clut)) return clut;
	if (!clut.data && inputs !== outputs)
		return corrupt("An ICC mAB without a table changes channels");
	let matrix: number[] | undefined;
	if (matrixAt) {
		if (matrixAt + 48 > tag.length) return corrupt("An ICC mAB matrix runs past its tag");
		matrix = Array.from({ length: 12 }, (_, index) => s15(tag, matrixAt + index * 4));
	}
	return success({
		inputs,
		pre: pre.data,
		clut: clut.data,
		middle: middle.data,
		matrix,
		post: post.data,
	});
}

/** `count` curves packed from `offset`, each starting on a four-byte boundary. */
function readCurves(tag: Uint8Array, offset: number, count: number): Result<Curve[], ImageError> {
	let curves: Curve[] = [];
	let at = offset;
	for (let index = 0; index < count; index++) {
		if (at + 12 > tag.length) return corrupt("An ICC LUT's curves run past its tag");
		let read = readCurve(tag.subarray(at));
		if (isFailure(read)) return read;
		curves.push(read.data.curve);
		at += read.data.size;
	}
	return success(curves);
}

/** An `mAB ` table: grid points per input, a precision of 1 or 2 bytes, then the nodes. */
function readAtoBClut(
	tag: Uint8Array,
	offset: number,
	inputs: number,
	outputs: number,
): Result<Clut, ImageError> {
	if (offset + 20 > tag.length) return corrupt("An ICC mAB table runs past its tag");
	let grid = Array.from({ length: inputs }, (_, index) => u8(tag, offset + index));
	let precision = u8(tag, offset + 16);
	if (grid.some((points) => points < 2) || (precision !== 1 && precision !== 2)) {
		return corrupt(`An ICC mAB table has ${grid.join("×")} points of ${precision} bytes`);
	}
	let nodes = nodeCount(grid);
	if (nodes > MAX_NODES) return corrupt("An ICC mAB table is too large");
	let start = offset + 20;
	let data = new Float32Array(nodes * outputs);
	if (start + data.length * precision > tag.length) {
		return corrupt("An ICC mAB table runs past its tag");
	}
	for (let index = 0; index < data.length; index++) {
		data[index] =
			precision === 1 ? u8(tag, start + index) / 255 : u16(tag, start + index * 2) / 65535;
	}
	return success(createClut(grid, outputs, data));
}

/** Runs the stages after the input curves, then decodes the PCS values to XYZ relative to D50. */
function evaluator(stages: Stages, encoding: Encoding): Lut {
	let { inputs, pre, clut, middle, matrix, post } = stages;
	let scratch = createScratch(inputs, 3);
	let value = new Float64Array(Math.max(inputs, 3));
	let table = new Float64Array(3);
	let evaluate = (curved: ArrayLike<number>) => {
		for (let index = 0; index < inputs; index++) value[index] = clamp(curved[index] ?? 0);
		if (clut) {
			interpolate(clut, value, table, scratch);
			value.set(table);
		}
		if (middle) applyCurves(middle, value);
		if (matrix) applyMatrix(matrix, value);
		if (post) applyCurves(post, value);
		return decode(value, encoding);
	};
	return {
		pre: Array.from({ length: inputs }, (_, index) => pre?.[index] ?? clamp),
		points: clut ? Math.max(...clut.grid) : 2,
		evaluate,
	};
}

/** Applies one curve per channel in place. */
function applyCurves(curves: Curve[], value: Float64Array): void {
	for (let index = 0; index < 3; index++) {
		value[index] = (curves[index] ?? clamp)(value[index] ?? 0);
	}
}

/** Applies an `mAB ` matrix: nine coefficients row by row, then three offsets, clamped to 0–1. */
function applyMatrix(m: number[], value: Float64Array): void {
	let [x = 0, y = 0, z = 0] = value;
	for (let row = 0; row < 3; row++) {
		value[row] = clamp(
			(m[row * 3] ?? 0) * x +
				(m[row * 3 + 1] ?? 0) * y +
				(m[row * 3 + 2] ?? 0) * z +
				(m[9 + row] ?? 0),
		);
	}
}

/** Decodes normalized PCS values to XYZ relative to D50. */
function decode(value: Float64Array, encoding: Encoding): number[] {
	let [x = 0, y = 0, z = 0] = value;
	if (encoding === "xyz") {
		let scale = 65535 / 32768;
		return [x * scale, y * scale, z * scale];
	}
	if (encoding === "lab-v2") {
		let scale = 65535 / 65280;
		return labToXYZ(x * scale * 100, y * scale * 255 - 128, z * scale * 255 - 128);
	}
	return labToXYZ(x * 100, y * 255 - 128, z * 255 - 128);
}
