/**
 * The colorimetry every ICC conversion ends in: 3×3 matrices, Bradford chromatic adaptation,
 * CIELAB to XYZ against the D50 profile connection white, and the sRGB primaries and transfer
 * function, with the constants lcms2 uses so conversions agree with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The ICC profile connection space white, D50, as XYZ. */
export const D50: readonly number[] = [0.9642, 1, 0.8249];

/** The Bradford cone response matrix, row-major. */
const BRADFORD: readonly number[] = [
	0.8951, 0.2664, -0.1614, -0.7502, 1.7135, 0.0367, 0.0389, -0.0685, 1.0296,
];

/** sRGB's red, green and blue chromaticities and its D65 white, as IEC 61966-2-1 gives them. */
const SRGB_CHROMATICITIES: readonly number[] = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06, 0.3127, 0.329];

/** Entries in the table {@link encodeTable} returns: linear light in steps of 1/16383. */
export const ENCODE_STEPS = 16384;

/** Tables built on first use and shared by every conversion. */
const TABLES: { encode?: Uint8Array; fromD50?: number[] } = {};

/** The product `a × b` of two row-major 3×3 matrices. */
export function multiply(a: readonly number[], b: readonly number[]): number[] {
	let out = Array.from({ length: 9 }, () => 0);
	for (let row = 0; row < 3; row++) {
		for (let column = 0; column < 3; column++) {
			let sum = 0;
			for (let k = 0; k < 3; k++) sum += (a[row * 3 + k] ?? 0) * (b[k * 3 + column] ?? 0);
			out[row * 3 + column] = sum;
		}
	}
	return out;
}

/** The inverse of a row-major 3×3 matrix, or `undefined` when it is singular. */
export function invert(m: readonly number[]): number[] | undefined {
	let [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0] = m;
	let det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
	if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return undefined;
	return [
		(e * i - f * h) / det,
		(c * h - b * i) / det,
		(b * f - c * e) / det,
		(f * g - d * i) / det,
		(a * i - c * g) / det,
		(c * d - a * f) / det,
		(d * h - e * g) / det,
		(b * g - a * h) / det,
		(a * e - b * d) / det,
	];
}

/** `m × v` for a row-major 3×3 matrix and a 3-vector. */
export function apply(m: readonly number[], v: readonly number[]): number[] {
	let [x = 0, y = 0, z = 0] = v;
	return [
		(m[0] ?? 0) * x + (m[1] ?? 0) * y + (m[2] ?? 0) * z,
		(m[3] ?? 0) * x + (m[4] ?? 0) * y + (m[5] ?? 0) * z,
		(m[6] ?? 0) * x + (m[7] ?? 0) * y + (m[8] ?? 0) * z,
	];
}

/**
 * The Bradford matrix that maps colors seen under white `from` to the colors that look the same
 * under white `to`; the identity when the whites match.
 */
export function bradford(from: readonly number[], to: readonly number[]): number[] {
	let inverse = invert(BRADFORD) ?? [1, 0, 0, 0, 1, 0, 0, 0, 1];
	let source = apply(BRADFORD, from);
	let target = apply(BRADFORD, to);
	let scale = [0, 1, 2].map((index) => (target[index] ?? 1) / (source[index] || 1));
	let diagonal = [scale[0] ?? 1, 0, 0, 0, scale[1] ?? 1, 0, 0, 0, scale[2] ?? 1];
	return multiply(inverse, multiply(diagonal, BRADFORD));
}

/** XYZ with Y = 1 for chromaticity `x`, `y`. */
function whiteOf(x: number, y: number): number[] {
	return [x / y, 1, (1 - x - y) / y];
}

/**
 * The matrix from XYZ relative to D50 to linear sRGB: Bradford-adapted to D65, then sRGB's own
 * matrix built from its primaries, as lcms2 builds its sRGB profile.
 */
export function fromD50ToLinearSRGB(): readonly number[] {
	if (TABLES.fromD50) return TABLES.fromD50;
	let [rx = 0, ry = 0, gx = 0, gy = 0, bx = 0, by = 0, wx = 0, wy = 0] = SRGB_CHROMATICITIES;
	let white = whiteOf(wx, wy);
	let primaries = [
		rx / ry,
		gx / gy,
		bx / by,
		1,
		1,
		1,
		(1 - rx - ry) / ry,
		(1 - gx - gy) / gy,
		(1 - bx - by) / by,
	];
	let scale = apply(invert(primaries) ?? primaries, white);
	let toXYZ = primaries.map((value, index) => value * (scale[index % 3] ?? 1));
	let toSRGB = invert(toXYZ) ?? toXYZ;
	TABLES.fromD50 = multiply(toSRGB, bradford(D50, white));
	return TABLES.fromD50;
}

/** CIELAB relative to D50 as XYZ. */
export function labToXYZ(l: number, a: number, b: number): number[] {
	let fy = (l + 16) / 116;
	let fx = fy + a / 500;
	let fz = fy - b / 200;
	return [
		(D50[0] ?? 1) * labInverse(fx),
		(D50[1] ?? 1) * labInverse(fy),
		(D50[2] ?? 1) * labInverse(fz),
	];
}

/** XYZ relative to D50 as CIELAB. */
export function xyzToLab(x: number, y: number, z: number): number[] {
	let fx = labForward(x / (D50[0] ?? 1));
	let fy = labForward(y / (D50[1] ?? 1));
	let fz = labForward(z / (D50[2] ?? 1));
	return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** CIELAB's cube-root companding with its linear toe. */
function labForward(t: number): number {
	return t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29;
}

/** The inverse of CIELAB's cube-root companding. */
export function labInverse(t: number): number {
	return t > 6 / 29 ? t * t * t : (108 / 841) * (t - 4 / 29);
}

/** Linear light 0–1 as an sRGB value 0–1, through the IEC 61966-2-1 transfer function. */
export function encodeSRGB(linear: number): number {
	if (!(linear > 0)) return 0;
	if (linear >= 1) return 1;
	return linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
}

/** An sRGB value 0–1 as linear light 0–1. */
export function decodeSRGB(value: number): number {
	return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/**
 * Linear light quantized to {@link ENCODE_STEPS} steps, mapped to rounded 8-bit sRGB, so the last
 * step of a conversion is one lookup; a step is at most a fifth of an 8-bit level.
 */
export function encodeTable(): Uint8Array {
	if (TABLES.encode) return TABLES.encode;
	let table = new Uint8Array(ENCODE_STEPS);
	for (let index = 0; index < ENCODE_STEPS; index++) {
		table[index] = Math.round(encodeSRGB(index / (ENCODE_STEPS - 1)) * 255);
	}
	TABLES.encode = table;
	return table;
}
