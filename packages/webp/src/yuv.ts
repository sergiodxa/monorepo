/**
 * Converts decoded VP8 planes to RGBA the way libwebp does by default: chroma upsampled with
 * the "fancy" 9-3-3-1 filter, then BT.601 limited-range YUV to RGB in 14-bit fixed point, so
 * results match the reference decoder rather than drifting by a rounding step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Planes } from "./vp8/decode.js";

/** `(value * coefficient) >> 8`, the fixed-point multiply of the conversion. */
function multiplyHigh(value: number, coefficient: number): number {
	return (value * coefficient) >> 8;
}

/** A 14-bit fixed-point value clamped and scaled to a byte. */
function clip(value: number): number {
	if ((value & ~16383) === 0) return value >> 6;
	return value < 0 ? 0 : 255;
}

/** Writes the RGB of one pixel from its luma and upsampled chroma. */
function writeRgb(out: Uint8ClampedArray, at: number, y: number, u: number, v: number) {
	let luma = multiplyHigh(y, 19077);
	out[at] = clip(luma + multiplyHigh(v, 26149) - 14234);
	out[at + 1] = clip(luma - multiplyHigh(u, 6419) - multiplyHigh(v, 13320) + 8708);
	out[at + 2] = clip(luma + multiplyHigh(u, 33050) - 17685);
	out[at + 3] = 255;
}

/**
 * Upsamples one chroma row pair horizontally for an output row of `width` pixels: `near` is
 * the chroma row closest to the output row (weight 3), `far` the other one (weight 1).
 */
function upsampleRow(
	near: Uint8Array,
	far: Uint8Array,
	base: number,
	width: number,
	out: Int32Array,
) {
	out[0] = (3 * (near[base] as number) + (far[base] as number) + 2) >> 2;
	let last = (width - 1) >> 1;
	for (let x = 1; x <= last; x++) {
		let topLeft = near[base + x - 1] as number;
		let top = near[base + x] as number;
		let left = far[base + x - 1] as number;
		let current = far[base + x] as number;
		let sum = topLeft + top + left + current + 8;
		let diagonal12 = (sum + 2 * (top + left)) >> 3;
		let diagonal03 = (sum + 2 * (topLeft + current)) >> 3;
		out[2 * x - 1] = (diagonal12 + topLeft) >> 1;
		out[2 * x] = (diagonal03 + top) >> 1;
	}
	if ((width & 1) === 0) {
		out[width - 1] = (3 * (near[base + last] as number) + (far[base + last] as number) + 2) >> 2;
	}
}

/**
 * Converts the visible part of the planes to RGBA with opaque alpha. Each output row blends
 * the chroma row it falls in with the next one away from it, clamped at the frame's edges.
 */
export function planesToRgba(planes: Planes): Uint8ClampedArray {
	let { width, height, stride } = planes;
	let chromaStride = stride / 2;
	let chromaRows = (height + 1) >> 1;
	let out = new Uint8ClampedArray(width * height * 4);
	let u = new Int32Array(width);
	let v = new Int32Array(width);
	for (let y = 0; y < height; y++) {
		let near = y >> 1;
		let far = Math.min(chromaRows - 1, Math.max(0, y & 1 ? near + 1 : near - 1));
		upsampleRow(
			planes.u.subarray(near * chromaStride),
			planes.u.subarray(far * chromaStride),
			0,
			width,
			u,
		);
		upsampleRow(
			planes.v.subarray(near * chromaStride),
			planes.v.subarray(far * chromaStride),
			0,
			width,
			v,
		);
		for (let x = 0; x < width; x++) {
			writeRgb(
				out,
				(y * width + x) * 4,
				planes.y[y * stride + x] as number,
				u[x] as number,
				v[x] as number,
			);
		}
	}
	return out;
}
