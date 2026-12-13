/**
 * Converts decoded VP8 planes to RGBA the way libwebp does by default: chroma upsampled with
 * the "fancy" 9-3-3-1 filter, then BT.601 limited-range YUV to RGB in 14-bit fixed point, so
 * results match the reference decoder exactly. Rows are converted in pairs sharing two chroma
 * rows, each pixel written as one 32-bit word.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Whether a `Uint32Array` stores its words least significant byte first, as nearly all do. */
const LITTLE_ENDIAN = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;

/** Where red, green, blue and alpha sit in a pixel word, so the bytes land in RGBA order. */
const RED_SHIFT = LITTLE_ENDIAN ? 0 : 24;
const GREEN_SHIFT = LITTLE_ENDIAN ? 8 : 16;
const BLUE_SHIFT = LITTLE_ENDIAN ? 16 : 8;

/** An opaque pixel's alpha byte in place. */
const OPAQUE = LITTLE_ENDIAN ? 0xff000000 : 0xff;

/** Offset into `CLIP` of a fixed-point value of zero. */
const CLIP_OFFSET = 512;

/**
 * A 14-bit fixed-point channel, shifted right by 6, to its clamped byte: every sum the
 * conversion forms lands between -512 and 587 after the shift.
 */
const CLIP = Uint8Array.from({ length: 1100 }, (_, index) => {
	let value = index - CLIP_OFFSET;
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
});

/** `(y * 19077) >> 8`, luma's share of every channel. */
const LUMA = Int32Array.from({ length: 256 }, (_, y) => (y * 19077) >> 8);

/** Red's chroma term from V. */
const RED_V = Int32Array.from({ length: 256 }, (_, v) => ((v * 26149) >> 8) - 14234);

/** Green's chroma terms from U and V, both subtracted. */
const GREEN_U = Int32Array.from({ length: 256 }, (_, u) => (u * 6419) >> 8);
const GREEN_V = Int32Array.from({ length: 256 }, (_, v) => ((v * 13320) >> 8) - 8708);

/** Blue's chroma term from U. */
const BLUE_U = Int32Array.from({ length: 256 }, (_, u) => ((u * 33050) >> 8) - 17685);

/** The decoded planes a conversion reads. */
export interface Planes {
	width: number;
	height: number;
	/** Padded to whole macroblocks; `u` and `v` rows are `stride / 2` bytes. */
	y: Uint8ClampedArray;
	u: Uint8ClampedArray;
	v: Uint8ClampedArray;
	/** Bytes per row of `y`. */
	stride: number;
}

/** One opaque pixel from its luma and packed `u | v << 16` chroma. */
function pixel(y: number, uv: number): number {
	let u = uv & 0xff;
	let v = uv >>> 16;
	let luma = LUMA[y] as number;
	let red = CLIP[((luma + (RED_V[v] as number)) >> 6) + CLIP_OFFSET] as number;
	let green = CLIP[
		((luma - (GREEN_U[u] as number) - (GREEN_V[v] as number)) >> 6) + CLIP_OFFSET
	] as number;
	let blue = CLIP[((luma + (BLUE_U[u] as number)) >> 6) + CLIP_OFFSET] as number;
	return OPAQUE | (red << RED_SHIFT) | (green << GREEN_SHIFT) | (blue << BLUE_SHIFT);
}

/**
 * Converts output row `top` from chroma rows `near` (weight 3) and `far` (weight 1) and, when
 * `bottom` is not -1, output row `bottom` from the same rows with the weights swapped. U and V
 * travel packed in one word, `u | v << 16`, so each step interpolates both at once.
 */
function convertPair(
	planes: Planes,
	out: Uint32Array,
	top: number,
	bottom: number,
	near: number,
	far: number,
) {
	let { width, stride, y: luma, u, v } = planes;
	let chromaStride = stride >> 1;
	let topY = top * stride;
	let bottomY = bottom * stride;
	let topOut = top * width;
	let bottomOut = bottom * width;
	let n = near * chromaStride;
	let f = far * chromaStride;
	let nearLeft = (u[n] as number) | ((v[n] as number) << 16);
	let farLeft = (u[f] as number) | ((v[f] as number) << 16);
	out[topOut] = pixel(luma[topY] as number, (3 * nearLeft + farLeft + 0x20002) >> 2);
	if (bottom >= 0) {
		out[bottomOut] = pixel(luma[bottomY] as number, (3 * farLeft + nearLeft + 0x20002) >> 2);
	}
	let last = (width - 1) >> 1;
	for (let x = 1; x <= last; x++) {
		let nearUv = (u[n + x] as number) | ((v[n + x] as number) << 16);
		let farUv = (u[f + x] as number) | ((v[f + x] as number) << 16);
		let sum = nearLeft + nearUv + farLeft + farUv + 0x80008;
		let diagonal12 = (sum + 2 * (nearUv + farLeft)) >> 3;
		let diagonal03 = (sum + 2 * (nearLeft + farUv)) >> 3;
		out[topOut + 2 * x - 1] = pixel(luma[topY + 2 * x - 1] as number, (diagonal12 + nearLeft) >> 1);
		out[topOut + 2 * x] = pixel(luma[topY + 2 * x] as number, (diagonal03 + nearUv) >> 1);
		if (bottom >= 0) {
			out[bottomOut + 2 * x - 1] = pixel(
				luma[bottomY + 2 * x - 1] as number,
				(diagonal03 + farLeft) >> 1,
			);
			out[bottomOut + 2 * x] = pixel(luma[bottomY + 2 * x] as number, (diagonal12 + farUv) >> 1);
		}
		nearLeft = nearUv;
		farLeft = farUv;
	}
	if ((width & 1) === 0) {
		out[topOut + width - 1] = pixel(
			luma[topY + width - 1] as number,
			(3 * nearLeft + farLeft + 0x20002) >> 2,
		);
		if (bottom >= 0) {
			out[bottomOut + width - 1] = pixel(
				luma[bottomY + width - 1] as number,
				(3 * farLeft + nearLeft + 0x20002) >> 2,
			);
		}
	}
}

/**
 * Converts output rows `from` up to `to` (exclusive) into `out`, one word per pixel, opaque.
 * Row 0 stands alone; after it rows go in pairs `2k - 1, 2k` sharing chroma rows `k - 1` and
 * `k`, so `from` must be 0 or odd, and `to` odd or the image's height.
 */
export function convertRows(planes: Planes, out: Uint32Array, from: number, to: number) {
	let chromaRows = (planes.height + 1) >> 1;
	let row = from;
	if (row === 0 && to > 0) {
		convertPair(planes, out, 0, -1, 0, 0);
		row = 1;
	}
	for (; row < to; row += 2) {
		let near = row >> 1;
		let far = Math.min(near + 1, chromaRows - 1);
		convertPair(planes, out, row, row + 1 < to ? row + 1 : -1, near, far);
	}
}
