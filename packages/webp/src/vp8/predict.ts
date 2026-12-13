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

/** The edge of the sub-block being predicted, reused by every call since a call never nests. */
const EDGE = new Int32Array(13);

/** Sub-block modes past the four shared ones. */
const LD_PRED = 4;
const RD_PRED = 5;
const VR_PRED = 6;
const VL_PRED = 7;
const HD_PRED = 8;

/** `value` clamped to a byte. */
function clampByte(value: number): number {
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/** Fills a `size`-square block at `at` with `value`. */
function fill(work: Uint8Array, at: number, size: number, value: number) {
	for (let y = 0; y < size; y++) work.fill(value, at + y * STRIDE, at + y * STRIDE + size);
}

/**
 * DC prediction for a 16×16 or 8×8 block: the rounded mean of the neighbours that exist, or
 * 128 at the frame's top-left corner.
 */
function predictDc(work: Uint8Array, at: number, size: number, hasTop: boolean, hasLeft: boolean) {
	let shift = size === 16 ? 4 : 3;
	let sum = 0;
	for (let i = 0; i < size; i++) {
		if (hasTop) sum += work[at - STRIDE + i] as number;
		if (hasLeft) sum += work[at + i * STRIDE - 1] as number;
	}
	let value = 128;
	if (hasTop && hasLeft) value = (sum + size) >> (shift + 1);
	else if (hasTop || hasLeft) value = (sum + (size >> 1)) >> shift;
	fill(work, at, size, value);
}

/** TrueMotion: each pixel is its column's top plus its row's left minus the corner. */
function predictTrueMotion(work: Uint8Array, at: number, size: number) {
	let corner = work[at - STRIDE - 1] as number;
	for (let y = 0; y < size; y++) {
		let left = (work[at + y * STRIDE - 1] as number) - corner;
		for (let x = 0; x < size; x++) {
			work[at + y * STRIDE + x] = clampByte((work[at - STRIDE + x] as number) + left);
		}
	}
}

/**
 * Predicts a 16×16 luma or 8×8 chroma block. DC uses only the neighbours inside the frame;
 * the other modes read the border, which holds 127 and 129 at the frame's edges.
 */
export function predictBlock(
	work: Uint8Array,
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
		for (let row = 0; row < size; row++)
			work.copyWithin(at + row * STRIDE, at - STRIDE, at - STRIDE + size);
	} else if (mode === HE_PRED) {
		for (let row = 0; row < size; row++) {
			let start = at + row * STRIDE;
			work.fill(work[start - 1] as number, start, start + size);
		}
	}
}

/** Rounded weighted mean `(a + 2b + c) / 4`. */
function average3(a: number, b: number, c: number): number {
	return (a + 2 * b + c + 2) >> 2;
}

/** Rounded mean `(a + b) / 2`. */
function average2(a: number, b: number): number {
	return (a + b + 1) >> 1;
}

/**
 * The edge of a 4×4 sub-block in one array: `edge[0..3]` are the left pixels bottom-up
 * (L, K, J, I), `edge[4]` the corner, `edge[5..12]` the eight pixels above and above-right.
 */
function readEdge(work: Uint8Array, at: number): Int32Array {
	let edge = EDGE;
	for (let i = 0; i < 4; i++) edge[3 - i] = work[at + i * STRIDE - 1] as number;
	for (let i = 0; i < 9; i++) edge[4 + i] = work[at - STRIDE - 1 + i] as number;
	return edge;
}

/** Writes `value` at sub-block pixel `(x, y)`. */
function put(work: Uint8Array, at: number, x: number, y: number, value: number) {
	work[at + y * STRIDE + x] = value;
}

/**
 * The diagonal modes that read along the edge array: each output pixel `(x, y)` takes an
 * average centred on an edge position, which these maps give per mode.
 */
function predictDiagonal(work: Uint8Array, at: number, mode: number, e: Int32Array) {
	let left = (i: number) => e[3 - i] as number;
	let top = (i: number) => e[5 + i] as number;
	let corner = e[4] as number;
	if (mode === LD_PRED) {
		for (let y = 0; y < 4; y++) {
			for (let x = 0; x < 4; x++) {
				let i = x + y;
				put(
					work,
					at,
					x,
					y,
					i === 6 ? average3(top(6), top(7), top(7)) : average3(top(i), top(i + 1), top(i + 2)),
				);
			}
		}
		return;
	}
	if (mode === RD_PRED) {
		for (let y = 0; y < 4; y++) {
			for (let x = 0; x < 4; x++) {
				let i = 4 - y + x;
				put(work, at, x, y, average3(e[i - 1] as number, e[i] as number, e[i + 1] as number));
			}
		}
		return;
	}
	predictSkewed(work, at, mode, left, top, corner);
}

/** The vertical-right, vertical-left, horizontal-down and horizontal-up modes. */
function predictSkewed(
	work: Uint8Array,
	at: number,
	mode: number,
	left: (i: number) => number,
	top: (i: number) => number,
	corner: number,
) {
	let [i, j, k, l] = [left(0), left(1), left(2), left(3)];
	let [a, b, c, d, e, f, g, h] = [top(0), top(1), top(2), top(3), top(4), top(5), top(6), top(7)];
	let x = corner;
	let rows: number[][] = [];
	if (mode === VR_PRED) {
		rows = [
			[average2(x, a), average2(a, b), average2(b, c), average2(c, d)],
			[average3(i, x, a), average3(x, a, b), average3(a, b, c), average3(b, c, d)],
			[average3(j, i, x), average2(x, a), average2(a, b), average2(b, c)],
			[average3(k, j, i), average3(i, x, a), average3(x, a, b), average3(a, b, c)],
		];
	} else if (mode === VL_PRED) {
		rows = [
			[average2(a, b), average2(b, c), average2(c, d), average2(d, e)],
			[average3(a, b, c), average3(b, c, d), average3(c, d, e), average3(d, e, f)],
			[average2(b, c), average2(c, d), average2(d, e), average3(e, f, g)],
			[average3(b, c, d), average3(c, d, e), average3(d, e, f), average3(f, g, h)],
		];
	} else if (mode === HD_PRED) {
		rows = [
			[average2(i, x), average3(i, x, a), average3(x, a, b), average3(a, b, c)],
			[average2(j, i), average3(j, i, x), average2(i, x), average3(i, x, a)],
			[average2(k, j), average3(k, j, i), average2(j, i), average3(j, i, x)],
			[average2(l, k), average3(l, k, j), average2(k, j), average3(k, j, i)],
		];
	} else {
		rows = [
			[average2(i, j), average3(i, j, k), average2(j, k), average3(j, k, l)],
			[average2(j, k), average3(j, k, l), average2(k, l), average3(k, l, l)],
			[average2(k, l), average3(k, l, l), l, l],
			[l, l, l, l],
		];
	}
	rows.forEach((row, y) => row.forEach((value, column) => put(work, at, column, y, value)));
}

/**
 * Predicts the 4×4 sub-block at `at`. Its above-right pixels come from the row above the
 * work area's luma block, which the caller fills for the sub-blocks of the right column.
 */
export function predictSubblock(work: Uint8Array, at: number, mode: number) {
	if (mode === DC_PRED) {
		let sum = 4;
		for (let i = 0; i < 4; i++)
			sum += (work[at - STRIDE + i] as number) + (work[at + i * STRIDE - 1] as number);
		fill(work, at, 4, sum >> 3);
	} else if (mode === TM_PRED) {
		predictTrueMotion(work, at, 4);
	} else if (mode === VE_PRED) {
		let values = [0, 1, 2, 3].map((i) =>
			average3(
				work[at - STRIDE + i - 1] as number,
				work[at - STRIDE + i] as number,
				work[at - STRIDE + i + 1] as number,
			),
		);
		for (let y = 0; y < 4; y++) values.forEach((value, x) => put(work, at, x, y, value));
	} else if (mode === HE_PRED) {
		let edge = readEdge(work, at);
		let [l, k, j, i, corner] = [edge[0], edge[1], edge[2], edge[3], edge[4]] as [
			number,
			number,
			number,
			number,
			number,
		];
		let values = [average3(corner, i, j), average3(i, j, k), average3(j, k, l), average3(k, l, l)];
		values.forEach((value, y) => work.fill(value, at + y * STRIDE, at + y * STRIDE + 4));
	} else {
		predictDiagonal(work, at, mode, readEdge(work, at));
	}
}
