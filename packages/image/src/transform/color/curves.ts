/**
 * The ICC tone curves: `curv` (identity, a gamma, or a sampled table) and `para` (the five
 * parametric function types), read with their sizes so a LUT tag's packed curve list can be
 * walked, and evaluated on 0–1 with the result clamped to 0–1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { success } from "@sdxc/result";

import type { ImageError } from "../../image.js";

import { corrupt, s15, signature, u16, u32, unsupported } from "./icc.js";

/** Parameters each `para` function type takes, by type. */
const PARAMETERS = [1, 3, 4, 5, 7];

/** A tone curve on 0–1. */
export interface Curve {
	(x: number): number;
}

/** A curve and the bytes it took, padded to the four-byte boundary the next element starts at. */
export interface ReadCurve {
	curve: Curve;
	size: number;
}

/** Clamps to 0–1, mapping NaN to 0. */
export function clamp(value: number): number {
	if (!(value > 0)) return 0;
	return value > 1 ? 1 : value;
}

/** The curve that changes nothing. */
export function identity(x: number): number {
	return clamp(x);
}

/** Linear interpolation of `table`, whose entries sample 0–1 evenly. */
export function sampled(table: Float32Array): Curve {
	let last = table.length - 1;
	if (last < 1) {
		let value = table[0] ?? 0;
		return () => value;
	}
	return (x) => {
		let position = clamp(x) * last;
		let index = Math.min(Math.floor(position), last - 1);
		let low = table[index] ?? 0;
		return low + ((table[index + 1] ?? 0) - low) * (position - index);
	};
}

/**
 * The `curv` or `para` curve at the start of `bytes`. A curve running past `bytes` fails as
 * `"corrupt"`, an unknown curve type or `para` function as `"unsupported"`.
 */
export function readCurve(bytes: Uint8Array): Result<ReadCurve, ImageError> {
	let type = signature(bytes, 0);
	if (type === "curv") return readCurv(bytes);
	if (type === "para") return readPara(bytes);
	return unsupported(`The ICC curve type "${type}" is unknown`);
}

/** A `curv` element: no entries is the identity, one a gamma, more a table. */
function readCurv(bytes: Uint8Array): Result<ReadCurve, ImageError> {
	let count = u32(bytes, 8);
	let length = 12 + count * 2;
	if (length > bytes.length) return corrupt(`A curv curve of ${count} entries runs past its tag`);
	let size = (length + 3) & ~3;
	if (count === 0) return success({ curve: identity, size });
	if (count === 1) {
		let gamma = u16(bytes, 12) / 256;
		return success({ curve: (x) => clamp(x) ** gamma, size });
	}
	let table = new Float32Array(count);
	for (let index = 0; index < count; index++) table[index] = u16(bytes, 12 + index * 2) / 65535;
	return success({ curve: sampled(table), size });
}

/** A `para` element of function type 0–4. */
function readPara(bytes: Uint8Array): Result<ReadCurve, ImageError> {
	let type = u16(bytes, 8);
	let count = PARAMETERS[type];
	if (count === undefined) return unsupported(`The ICC para function type ${type} is unknown`);
	let length = 12 + count * 4;
	if (length > bytes.length) return corrupt(`A para curve of type ${type} runs past its tag`);
	let [g = 1, a = 1, b = 0, c = 0, d = 0, e = 0, f = 0] = Array.from(
		{ length: count },
		(_, index) => s15(bytes, 12 + index * 4),
	);
	return success({ curve: parametric(type, g, a, b, c, d, e, f), size: (length + 3) & ~3 });
}

/** A negative or NaN base raised to the gamma reads as 0, as lcms2 evaluates it. */
function power(base: number, gamma: number): number {
	return base > 0 ? base ** gamma : 0;
}

/**
 * The `para` function of `type` with ICC's parameter names: 0 is `X^g`, 1 adds a scale and
 * offset with a cut-off, 2 a constant on top, 3 a linear segment below `d`, 4 offsets on both.
 */
export function parametric(
	type: number,
	g: number,
	a: number,
	b: number,
	c: number,
	d: number,
	e: number,
	f: number,
): Curve {
	if (type === 0) return (x) => clamp(power(x, g));
	if (type === 1) return (x) => clamp(x >= -b / a ? power(a * x + b, g) : 0);
	if (type === 2) return (x) => clamp(x >= -b / a ? power(a * x + b, g) + c : c);
	if (type === 3) return (x) => clamp(x >= d ? power(a * x + b, g) : c * x);
	return (x) => clamp(x >= d ? power(a * x + b, g) + e : c * x + f);
}
