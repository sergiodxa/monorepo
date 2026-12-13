/**
 * Intra prediction (RFC 6386, section 12) into a macroblock work area laid out with a border:
 * the row above and the column to the left of each plane hold the neighbours, 127 above the
 * frame and 129 left of it, so every mode reads its edges the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { DC_PRED, HE_PRED, TM_PRED, VE_PRED } from "./modes.js";

/** Bytes per row of the work area. */
export const STRIDE = 32;

/** Offset of the luma block's top-left pixel: one border row down, eight columns in. */
export const Y_OFFSET = STRIDE + 8;

/** Offset of the U block's top-left pixel, below the luma block and its own border row. */
export const U_OFFSET = Y_OFFSET + 17 * STRIDE;

/** Offset of the V block's top-left pixel, beside U. */
export const V_OFFSET = U_OFFSET + 16;

/** Bytes in the work area. */
export const WORK_SIZE = 26 * STRIDE;

/** Sub-block modes past the four shared ones. */
const LD_PRED = 4;
const RD_PRED = 5;
const VR_PRED = 6;
const VL_PRED = 7;
const HD_PRED = 8;

/** Fills a `size`-square block at `at` with `value`. */
function fill(work: Uint8ClampedArray, at: number, size: number, value: number) {
	for (let row = at; row < at + size * STRIDE; row += STRIDE) {
		for (let x = row; x < row + size; x++) work[x] = value;
	}
}

/**
 * DC prediction for a 16×16 or 8×8 block: the rounded mean of the neighbours that exist, or
 * 128 at the frame's top-left corner.
 */
function predictDc(
	work: Uint8ClampedArray,
	at: number,
	size: number,
	hasTop: boolean,
	hasLeft: boolean,
) {
	let shift = size === 16 ? 4 : 3;
	let top = 0;
	let left = 0;
	for (let i = 0; i < size; i++) {
		top += work[at - STRIDE + i] as number;
		left += work[at + i * STRIDE - 1] as number;
	}
	let value = 128;
	if (hasTop && hasLeft) value = (top + left + size) >> (shift + 1);
	else if (hasTop) value = (top + (size >> 1)) >> shift;
	else if (hasLeft) value = (left + (size >> 1)) >> shift;
	fill(work, at, size, value);
}

/** TrueMotion: each pixel is its column's top plus its row's left minus the corner, clamped. */
function predictTrueMotion(work: Uint8ClampedArray, at: number, size: number) {
	let corner = work[at - STRIDE - 1] as number;
	let top = at - STRIDE;
	for (let row = at; row < at + size * STRIDE; row += STRIDE) {
		let left = (work[row - 1] as number) - corner;
		for (let x = 0; x < size; x++) work[row + x] = (work[top + x] as number) + left;
	}
}

/**
 * Predicts a 16×16 luma or 8×8 chroma block. DC uses only the neighbours inside the frame;
 * the other modes read the border, which holds 127 and 129 at the frame's edges.
 */
export function predictBlock(
	work: Uint8ClampedArray,
	at: number,
	size: number,
	mode: number,
	x: number,
	y: number,
) {
	if (mode === DC_PRED) {
		predictDc(work, at, size, y > 0, x > 0);
	} else if (mode === TM_PRED) {
		predictTrueMotion(work, at, size);
	} else if (mode === VE_PRED) {
		let top = at - STRIDE;
		for (let row = at; row < at + size * STRIDE; row += STRIDE) {
			for (let x = 0; x < size; x++) work[row + x] = work[top + x] as number;
		}
	} else if (mode === HE_PRED) {
		for (let row = at; row < at + size * STRIDE; row += STRIDE) {
			let left = work[row - 1] as number;
			for (let x = row; x < row + size; x++) work[x] = left;
		}
	}
}

/** Rounded weighted mean `(a + 2b + c) / 4`. */
function avg3(a: number, b: number, c: number): number {
	return (a + 2 * b + c + 2) >> 2;
}

/** Rounded mean `(a + b) / 2`. */
function avg2(a: number, b: number): number {
	return (a + b + 1) >> 1;
}

/** Writes one 4-pixel row of a sub-block. */
function row4(work: Uint8ClampedArray, at: number, a: number, b: number, c: number, d: number) {
	work[at] = a;
	work[at + 1] = b;
	work[at + 2] = c;
	work[at + 3] = d;
}

/**
 * The modes that read only the row above and its right neighbours: vertical, and the
 * down-left and vertical-left diagonals.
 */
function predictFromTop(work: Uint8ClampedArray, at: number, mode: number) {
	let t = at - STRIDE;
	let x = work[t - 1] as number;
	let a = work[t] as number;
	let b = work[t + 1] as number;
	let c = work[t + 2] as number;
	let d = work[t + 3] as number;
	let e = work[t + 4] as number;
	let f = work[t + 5] as number;
	let g = work[t + 6] as number;
	let h = work[t + 7] as number;
	let s = STRIDE;
	if (mode === VE_PRED) {
		let v0 = avg3(x, a, b);
		let v1 = avg3(a, b, c);
		let v2 = avg3(b, c, d);
		let v3 = avg3(c, d, e);
		for (let row = at; row < at + 4 * s; row += s) row4(work, row, v0, v1, v2, v3);
	} else if (mode === LD_PRED) {
		let abc = avg3(a, b, c);
		let bcd = avg3(b, c, d);
		let cde = avg3(c, d, e);
		let def = avg3(d, e, f);
		let efg = avg3(e, f, g);
		let fgh = avg3(f, g, h);
		let ghh = avg3(g, h, h);
		row4(work, at, abc, bcd, cde, def);
		row4(work, at + s, bcd, cde, def, efg);
		row4(work, at + 2 * s, cde, def, efg, fgh);
		row4(work, at + 3 * s, def, efg, fgh, ghh);
	} else {
		let ab = avg2(a, b);
		let bc = avg2(b, c);
		let cd = avg2(c, d);
		let de = avg2(d, e);
		row4(work, at, ab, bc, cd, de);
		row4(work, at + s, avg3(a, b, c), avg3(b, c, d), avg3(c, d, e), avg3(d, e, f));
		row4(work, at + 2 * s, bc, cd, de, avg3(e, f, g));
		row4(work, at + 3 * s, avg3(b, c, d), avg3(c, d, e), avg3(d, e, f), avg3(f, g, h));
	}
}

/** Horizontal and horizontal-up: the modes that read only the column to the left. */
function predictFromLeft(work: Uint8ClampedArray, at: number, mode: number) {
	let s = STRIDE;
	let x = work[at - s - 1] as number;
	let i = work[at - 1] as number;
	let j = work[at + s - 1] as number;
	let k = work[at + 2 * s - 1] as number;
	let l = work[at + 3 * s - 1] as number;
	if (mode === HE_PRED) {
		let v0 = avg3(x, i, j);
		let v1 = avg3(i, j, k);
		let v2 = avg3(j, k, l);
		let v3 = avg3(k, l, l);
		row4(work, at, v0, v0, v0, v0);
		row4(work, at + s, v1, v1, v1, v1);
		row4(work, at + 2 * s, v2, v2, v2, v2);
		row4(work, at + 3 * s, v3, v3, v3, v3);
		return;
	}
	let jk = avg2(j, k);
	let kl = avg2(k, l);
	let jkl = avg3(j, k, l);
	let kll = avg3(k, l, l);
	row4(work, at, avg2(i, j), avg3(i, j, k), jk, jkl);
	row4(work, at + s, jk, jkl, kl, kll);
	row4(work, at + 2 * s, kl, kll, l, l);
	row4(work, at + 3 * s, l, l, l, l);
}

/** The modes that read the corner, the row above and the column to the left. */
function predictFromCorner(work: Uint8ClampedArray, at: number, mode: number) {
	let s = STRIDE;
	let t = at - s;
	let x = work[t - 1] as number;
	let a = work[t] as number;
	let b = work[t + 1] as number;
	let c = work[t + 2] as number;
	let d = work[t + 3] as number;
	let i = work[at - 1] as number;
	let j = work[at + s - 1] as number;
	let k = work[at + 2 * s - 1] as number;
	let l = work[at + 3 * s - 1] as number;
	if (mode === RD_PRED) {
		let jkl = avg3(j, k, l);
		let ijk = avg3(i, j, k);
		let xij = avg3(x, i, j);
		let axi = avg3(a, x, i);
		let bax = avg3(b, a, x);
		let cba = avg3(c, b, a);
		row4(work, at, axi, bax, cba, avg3(d, c, b));
		row4(work, at + s, xij, axi, bax, cba);
		row4(work, at + 2 * s, ijk, xij, axi, bax);
		row4(work, at + 3 * s, jkl, ijk, xij, axi);
	} else if (mode === VR_PRED) {
		let xa = avg2(x, a);
		let ab = avg2(a, b);
		let bc = avg2(b, c);
		let ixa = avg3(i, x, a);
		let xab = avg3(x, a, b);
		let abc = avg3(a, b, c);
		row4(work, at, xa, ab, bc, avg2(c, d));
		row4(work, at + s, ixa, xab, abc, avg3(b, c, d));
		row4(work, at + 2 * s, avg3(j, i, x), xa, ab, bc);
		row4(work, at + 3 * s, avg3(k, j, i), ixa, xab, abc);
	} else {
		let ix = avg2(i, x);
		let ji = avg2(j, i);
		let kj = avg2(k, j);
		let ixa = avg3(i, x, a);
		let jix = avg3(j, i, x);
		let kji = avg3(k, j, i);
		row4(work, at, ix, ixa, avg3(x, a, b), avg3(a, b, c));
		row4(work, at + s, ji, jix, ix, ixa);
		row4(work, at + 2 * s, kj, kji, ji, jix);
		row4(work, at + 3 * s, avg2(l, k), avg3(l, k, j), kj, kji);
	}
}

/**
 * Predicts the 4×4 sub-block at `at`. Its above-right pixels come from the row above the
 * work area's luma block, which the caller fills for the sub-blocks of the right column.
 */
export function predictSubblock(work: Uint8ClampedArray, at: number, mode: number) {
	if (mode === DC_PRED) {
		let s = STRIDE;
		let t = at - s;
		let sum =
			4 +
			(work[t] as number) +
			(work[t + 1] as number) +
			(work[t + 2] as number) +
			(work[t + 3] as number) +
			(work[at - 1] as number) +
			(work[at + s - 1] as number) +
			(work[at + 2 * s - 1] as number) +
			(work[at + 3 * s - 1] as number);
		fill(work, at, 4, sum >> 3);
	} else if (mode === TM_PRED) {
		predictTrueMotion(work, at, 4);
	} else if (mode === VE_PRED || mode === LD_PRED || mode === VL_PRED) {
		predictFromTop(work, at, mode);
	} else if (mode === HE_PRED || mode > HD_PRED) {
		predictFromLeft(work, at, mode);
	} else {
		predictFromCorner(work, at, mode);
	}
}
