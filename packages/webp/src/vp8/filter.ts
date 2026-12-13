/**
 * VP8's in-loop deblocking filters (RFC 6386, section 15), run over the reconstructed planes
 * macroblock by macroblock: the simple filter on luma edges, or the normal filter on luma and
 * chroma with its high-edge-variance switch between a 2-tap and a 4- or 6-tap adjustment.
 * Each edge is one loop with branch-free absolute values and table clamps; the planes are
 * clamped arrays, so a write past a byte's range saturates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How strongly one macroblock's edges are filtered. */
export interface FilterStrength {
	/** The edge limit for inner edges; macroblock edges use `limit + 4`. 0 turns filtering off. */
	limit: number;
	/** The interior limit on neighbouring differences. */
	interior: number;
	/** The high-edge-variance threshold. */
	hevThreshold: number;
}

/** Offset into `SIGNED_CLIP` of zero: it covers every `3 * (q0 - p0) + (p1 - q1)`. */
const SIGNED_OFFSET = 1020;

/** A value between -1020 and 1020 clamped to a signed byte. */
const SIGNED_CLIP = Int8Array.from({ length: 2 * SIGNED_OFFSET + 1 }, (_, index) =>
	Math.min(127, Math.max(-128, index - SIGNED_OFFSET)),
);

/** Offset into `ADJUSTMENT_CLIP` of zero: it covers every adjustment `(a + 4) >> 3`. */
const ADJUSTMENT_OFFSET = 128;

/** An adjustment between -128 and 127 clamped to `-16..15`. */
const ADJUSTMENT_CLIP = Int8Array.from({ length: 2 * ADJUSTMENT_OFFSET }, (_, index) =>
	Math.min(15, Math.max(-16, index - ADJUSTMENT_OFFSET)),
);

/** The 2-tap adjustment of the two pixels nearest the edge at `p`; `outer` is `p1 - q1`. */
function filter2(
	plane: Uint8ClampedArray,
	p: number,
	across: number,
	p0: number,
	q0: number,
	outer: number,
) {
	let a = 3 * (q0 - p0) + (SIGNED_CLIP[outer + SIGNED_OFFSET] as number);
	plane[p - across] = p0 + (ADJUSTMENT_CLIP[((a + 3) >> 3) + ADJUSTMENT_OFFSET] as number);
	plane[p] = q0 - (ADJUSTMENT_CLIP[((a + 4) >> 3) + ADJUSTMENT_OFFSET] as number);
}

/**
 * Runs the simple filter along the edge whose first pixel past it is `start`: `across` steps
 * over the edge, `along` to the next of its `length` pixels.
 */
export function simpleEdge(
	plane: Uint8ClampedArray,
	start: number,
	across: number,
	along: number,
	length: number,
	limit: number,
) {
	let threshold = 2 * limit + 1;
	let end = start + length * along;
	for (let p = start; p < end; p += along) {
		let p1 = plane[p - 2 * across] as number;
		let p0 = plane[p - across] as number;
		let q0 = plane[p] as number;
		let q1 = plane[p + across] as number;
		let d = p0 - q0;
		let e = p1 - q1;
		let sd = d >> 31;
		let se = e >> 31;
		if (threshold - 4 * ((d ^ sd) - sd) - ((e ^ se) - se) < 0) continue;
		filter2(plane, p, across, p0, q0, e);
	}
}

/**
 * Runs the normal filter along an edge laid out as for `simpleEdge`; `outer` picks the 6-tap
 * macroblock-edge variant over the 4-tap inner one where variance is low. The six interior
 * differences are tested at once: any above `interior` makes their OR negative.
 */
export function normalEdge(
	plane: Uint8ClampedArray,
	start: number,
	across: number,
	along: number,
	length: number,
	strength: FilterStrength,
	limit: number,
	outer: boolean,
) {
	let threshold = 2 * limit + 1;
	let interior = strength.interior;
	let hev = strength.hevThreshold;
	let end = start + length * along;
	for (let p = start; p < end; p += along) {
		let p1 = plane[p - 2 * across] as number;
		let p0 = plane[p - across] as number;
		let q0 = plane[p] as number;
		let q1 = plane[p + across] as number;
		let d = p0 - q0;
		let e = p1 - q1;
		let sd = d >> 31;
		let se = e >> 31;
		if (threshold - 4 * ((d ^ sd) - sd) - ((e ^ se) - se) < 0) continue;
		let p3 = plane[p - 4 * across] as number;
		let p2 = plane[p - 3 * across] as number;
		let q2 = plane[p + 2 * across] as number;
		let q3 = plane[p + 3 * across] as number;
		let p10 = p1 - p0;
		let q10 = q1 - q0;
		let d32 = p3 - p2;
		let d21 = p2 - p1;
		let e32 = q3 - q2;
		let e21 = q2 - q1;
		let sp = p10 >> 31;
		let sq = q10 >> 31;
		let ap = (p10 ^ sp) - sp;
		let aq = (q10 ^ sq) - sq;
		let s32 = d32 >> 31;
		let s21 = d21 >> 31;
		let t32 = e32 >> 31;
		let t21 = e21 >> 31;
		let within =
			(interior - ap) |
			(interior - aq) |
			(interior - ((d32 ^ s32) - s32)) |
			(interior - ((d21 ^ s21) - s21)) |
			(interior - ((e32 ^ t32) - t32)) |
			(interior - ((e21 ^ t21) - t21));
		if (within < 0) continue;
		if (((hev - ap) | (hev - aq)) < 0) {
			filter2(plane, p, across, p0, q0, e);
		} else if (outer) {
			let a = SIGNED_CLIP[
				3 * (q0 - p0) + (SIGNED_CLIP[e + SIGNED_OFFSET] as number) + SIGNED_OFFSET
			] as number;
			let a1 = (27 * a + 63) >> 7;
			let a2 = (18 * a + 63) >> 7;
			let a3 = (9 * a + 63) >> 7;
			plane[p - 3 * across] = p2 + a3;
			plane[p - 2 * across] = p1 + a2;
			plane[p - across] = p0 + a1;
			plane[p] = q0 - a1;
			plane[p + across] = q1 - a2;
			plane[p + 2 * across] = q2 - a3;
		} else {
			let a = 3 * (q0 - p0);
			let a1 = ADJUSTMENT_CLIP[((a + 4) >> 3) + ADJUSTMENT_OFFSET] as number;
			let a3 = (a1 + 1) >> 1;
			plane[p - 2 * across] = p1 + a3;
			plane[p - across] = p0 + (ADJUSTMENT_CLIP[((a + 3) >> 3) + ADJUSTMENT_OFFSET] as number);
			plane[p] = q0 - a1;
			plane[p + across] = q1 - a3;
		}
	}
}
