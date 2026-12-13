/**
 * VP8's in-loop deblocking filters (RFC 6386, section 15), run over the reconstructed planes
 * macroblock by macroblock: the simple filter on luma edges, or the normal filter on luma and
 * chroma with its high-edge-variance switch between a 2-tap and a 4- or 6-tap adjustment.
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

/** `value` clamped to a signed byte. */
function signedClamp(value: number): number {
	if (value < -128) return -128;
	return value > 127 ? 127 : value;
}

/** `value` clamped to `-16..15`, the range of a filter adjustment after its shift. */
function adjustmentClamp(value: number): number {
	if (value < -16) return -16;
	return value > 15 ? 15 : value;
}

/** `value` clamped to a byte. */
function clampByte(value: number): number {
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/** Adjusts the two pixels nearest the edge at `p`, across `step`. */
function filter2(plane: Uint8Array, p: number, step: number) {
	let p1 = plane[p - 2 * step] as number;
	let p0 = plane[p - step] as number;
	let q0 = plane[p] as number;
	let q1 = plane[p + step] as number;
	let a = 3 * (q0 - p0) + signedClamp(p1 - q1);
	let a1 = adjustmentClamp((a + 4) >> 3);
	let a2 = adjustmentClamp((a + 3) >> 3);
	plane[p - step] = clampByte(p0 + a2);
	plane[p] = clampByte(q0 - a1);
}

/** Adjusts the four pixels nearest an inner edge where variance is low. */
function filter4(plane: Uint8Array, p: number, step: number) {
	let p1 = plane[p - 2 * step] as number;
	let p0 = plane[p - step] as number;
	let q0 = plane[p] as number;
	let q1 = plane[p + step] as number;
	let a = 3 * (q0 - p0);
	let a1 = adjustmentClamp((a + 4) >> 3);
	let a2 = adjustmentClamp((a + 3) >> 3);
	let a3 = (a1 + 1) >> 1;
	plane[p - 2 * step] = clampByte(p1 + a3);
	plane[p - step] = clampByte(p0 + a2);
	plane[p] = clampByte(q0 - a1);
	plane[p + step] = clampByte(q1 - a3);
}

/** Adjusts the six pixels nearest a macroblock edge where variance is low. */
function filter6(plane: Uint8Array, p: number, step: number) {
	let p2 = plane[p - 3 * step] as number;
	let p1 = plane[p - 2 * step] as number;
	let p0 = plane[p - step] as number;
	let q0 = plane[p] as number;
	let q1 = plane[p + step] as number;
	let q2 = plane[p + 2 * step] as number;
	let a = signedClamp(3 * (q0 - p0) + signedClamp(p1 - q1));
	let a1 = (27 * a + 63) >> 7;
	let a2 = (18 * a + 63) >> 7;
	let a3 = (9 * a + 63) >> 7;
	plane[p - 3 * step] = clampByte(p2 + a3);
	plane[p - 2 * step] = clampByte(p1 + a2);
	plane[p - step] = clampByte(p0 + a1);
	plane[p] = clampByte(q0 - a1);
	plane[p + step] = clampByte(q1 - a2);
	plane[p + 2 * step] = clampByte(q2 - a3);
}

/** Whether the edge at `p` differs enough across to need filtering under `limit`. */
function needsFilter(plane: Uint8Array, p: number, step: number, limit: number): boolean {
	let p1 = plane[p - 2 * step] as number;
	let p0 = plane[p - step] as number;
	let q0 = plane[p] as number;
	let q1 = plane[p + step] as number;
	return 4 * Math.abs(p0 - q0) + Math.abs(p1 - q1) <= 2 * limit + 1;
}

/** `needsFilter`, and every neighbouring difference on both sides within `interior`. */
function needsNormalFilter(
	plane: Uint8Array,
	p: number,
	step: number,
	limit: number,
	interior: number,
): boolean {
	if (!needsFilter(plane, p, step, limit)) return false;
	for (let i = -4; i < 3; i++) {
		if (i === -1) continue;
		let difference = (plane[p + i * step] as number) - (plane[p + (i + 1) * step] as number);
		if (Math.abs(difference) > interior) return false;
	}
	return true;
}

/** Whether either side of the edge varies more than `threshold`. */
function highVariance(plane: Uint8Array, p: number, step: number, threshold: number): boolean {
	let p1 = plane[p - 2 * step] as number;
	let p0 = plane[p - step] as number;
	let q0 = plane[p] as number;
	let q1 = plane[p + step] as number;
	return Math.abs(p1 - p0) > threshold || Math.abs(q1 - q0) > threshold;
}

/**
 * Runs the simple filter along the edge whose first pixel past it is `start`: `across` steps
 * over the edge, `along` to the next of its `length` pixels.
 */
export function simpleEdge(
	plane: Uint8Array,
	start: number,
	across: number,
	along: number,
	length: number,
	limit: number,
) {
	for (let i = 0; i < length; i++) {
		let p = start + i * along;
		if (needsFilter(plane, p, across, limit)) filter2(plane, p, across);
	}
}

/**
 * Runs the normal filter along an edge laid out as for `simpleEdge`; `outer` picks the 6-tap
 * macroblock-edge variant over the 4-tap inner one.
 */
export function normalEdge(
	plane: Uint8Array,
	start: number,
	across: number,
	along: number,
	length: number,
	strength: FilterStrength,
	limit: number,
	outer: boolean,
) {
	for (let i = 0; i < length; i++) {
		let p = start + i * along;
		if (!needsNormalFilter(plane, p, across, limit, strength.interior)) continue;
		if (highVariance(plane, p, across, strength.hevThreshold)) filter2(plane, p, across);
		else if (outer) filter6(plane, p, across);
		else filter4(plane, p, across);
	}
}
