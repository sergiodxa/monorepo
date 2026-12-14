/**
 * Converts straight RGBA to the YUV 4:2:0 planes VP8 codes, in libwebp's fixed-point BT.601
 * form, padded to whole macroblocks by repeating the last row and column. Chroma averages each
 * 2×2 block weighted by alpha, and fully transparent areas are flattened, so invisible pixels
 * cost almost nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

/** Fixed-point bits of the conversion weights. */
const YUV_FIX = 16;

/** Half of one unit, for rounding. */
const YUV_HALF = 1 << (YUV_FIX - 1);

/** Macroblock-aligned planes: luma `stride` wide, chroma half that. */
export interface Planes {
	y: Uint8Array;
	u: Uint8Array;
	v: Uint8Array;
	stride: number;
	columns: number;
	rows: number;
}

/** A chroma value from the sums of four pixels' channels, clamped to a byte. */
function chroma(sum: number): number {
	let value = (sum + (YUV_HALF << 2) + (128 << (YUV_FIX + 2))) >> (YUV_FIX + 2);
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/**
 * The planes of `image`. Rows convert top to bottom and yield as they go.
 *
 * @yields A quarter of the pixels converted since the last yield
 */
export function* toPlanes(image: Image, alpha: boolean): Generator<number, Planes> {
	let { width, height, data } = image;
	let columns = (width + 15) >> 4;
	let rows = (height + 15) >> 4;
	let stride = columns * 16;
	let chromaStride = stride >> 1;
	let y = new Uint8Array(stride * rows * 16);
	let u = new Uint8Array(chromaStride * rows * 8);
	let v = new Uint8Array(chromaStride * rows * 8);
	let chromaWidth = (width + 1) >> 1;
	for (let row = 0; row < height; row++) {
		let source = row * width * 4;
		let target = row * stride;
		for (let x = 0; x < width; x++, source += 4) {
			let luma =
				16839 * (data[source] as number) +
				33059 * (data[source + 1] as number) +
				6420 * (data[source + 2] as number);
			y[target + x] = (luma + YUV_HALF + (16 << YUV_FIX)) >> YUV_FIX;
		}
		if ((row & 1) === 0 && row + 1 < height) continue;
		let top = (row & ~1) * width * 4;
		let bottom = row * width * 4;
		let out = (row >> 1) * chromaStride;
		let from = 0;
		if (!alpha) {
			opaqueChromaRow(data, top, bottom, width, u, v, out);
			from = width >> 1;
		}
		for (let cx = from; cx < chromaWidth; cx++) {
			let left = cx * 2 * 4;
			let right = Math.min(cx * 2 + 1, width - 1) * 4;
			let a0 = top + left;
			let a1 = top + right;
			let a2 = bottom + left;
			let a3 = bottom + right;
			let w0 = alpha ? (data[a0 + 3] as number) : 255;
			let w1 = alpha ? (data[a1 + 3] as number) : 255;
			let w2 = alpha ? (data[a2 + 3] as number) : 255;
			let w3 = alpha ? (data[a3 + 3] as number) : 255;
			let r = 0;
			let g = 0;
			let b = 0;
			if (w0 === w1 && w1 === w2 && w2 === w3) {
				r =
					(data[a0] as number) + (data[a1] as number) + (data[a2] as number) + (data[a3] as number);
				g =
					(data[a0 + 1] as number) +
					(data[a1 + 1] as number) +
					(data[a2 + 1] as number) +
					(data[a3 + 1] as number);
				b =
					(data[a0 + 2] as number) +
					(data[a1 + 2] as number) +
					(data[a2 + 2] as number) +
					(data[a3 + 2] as number);
			} else {
				let weight = w0 + w1 + w2 + w3;
				r = weighted(data, 0, a0, a1, a2, a3, w0, w1, w2, w3, weight);
				g = weighted(data, 1, a0, a1, a2, a3, w0, w1, w2, w3, weight);
				b = weighted(data, 2, a0, a1, a2, a3, w0, w1, w2, w3, weight);
			}
			u[out + cx] = chroma(-9719 * r - 19081 * g + 28800 * b);
			v[out + cx] = chroma(28800 * r - 24116 * g - 4684 * b);
		}
		if (row % 64 === 63) yield (64 * width) >> 2;
	}
	pad(y, width, height, stride, rows * 16);
	pad(u, chromaWidth, (height + 1) >> 1, chromaStride, rows * 8);
	pad(v, chromaWidth, (height + 1) >> 1, chromaStride, rows * 8);
	let planes = { y, u, v, stride, columns, rows };
	if (alpha) flattenTransparent(planes, image);
	return planes;
}

/**
 * Converts the whole 2×2 blocks of an opaque pair of rows starting at byte offsets `top` and
 * `bottom`, every pixel weighing the same; an odd last column is left to the caller.
 */
function opaqueChromaRow(
	data: Uint8ClampedArray,
	top: number,
	bottom: number,
	width: number,
	u: Uint8Array,
	v: Uint8Array,
	out: number,
) {
	let pairs = width >> 1;
	for (let cx = 0; cx < pairs; cx++) {
		let a = top + cx * 8;
		let c = bottom + cx * 8;
		let r =
			(data[a] as number) + (data[a + 4] as number) + (data[c] as number) + (data[c + 4] as number);
		let g =
			(data[a + 1] as number) +
			(data[a + 5] as number) +
			(data[c + 1] as number) +
			(data[c + 5] as number);
		let b =
			(data[a + 2] as number) +
			(data[a + 6] as number) +
			(data[c + 2] as number) +
			(data[c + 6] as number);
		u[out + cx] = chroma(-9719 * r - 19081 * g + 28800 * b);
		v[out + cx] = chroma(28800 * r - 24116 * g - 4684 * b);
	}
}

/** Four times the alpha-weighted mean of one channel of four pixels, so it scales like a sum. */
function weighted(
	data: Uint8ClampedArray,
	channel: number,
	a0: number,
	a1: number,
	a2: number,
	a3: number,
	w0: number,
	w1: number,
	w2: number,
	w3: number,
	weight: number,
): number {
	let sum =
		(data[a0 + channel] as number) * w0 +
		(data[a1 + channel] as number) * w1 +
		(data[a2 + channel] as number) * w2 +
		(data[a3 + channel] as number) * w3;
	return Math.round((sum * 4) / weight);
}

/** Repeats a plane's last column and row out to the padded size. */
function pad(plane: Uint8Array, width: number, height: number, stride: number, rows: number) {
	for (let row = 0; row < height; row++) {
		let at = row * stride;
		plane.fill(plane[at + width - 1] as number, at + width, at + stride);
	}
	let last = (height - 1) * stride;
	for (let row = height; row < rows; row++) plane.copyWithin(row * stride, last, last + stride);
}

/** Whether every pixel of the 8×8 block at `(bx, by)`, clipped to the image, is transparent. */
function transparentBlock(image: Image, bx: number, by: number): boolean {
	let { width, height, data } = image;
	for (let y = by; y < Math.min(by + 8, height); y++) {
		for (let x = bx; x < Math.min(bx + 8, width); x++) {
			if (data[(y * width + x) * 4 + 3] !== 0) return false;
		}
	}
	return true;
}

/**
 * Fills each fully transparent 8×8 luma block, and its 4×4 chroma, with one value: the first
 * pixel of the first block in a run of transparent blocks, so a transparent area codes as flat.
 */
function flattenTransparent(planes: Planes, image: Image) {
	let { y, u, v, stride } = planes;
	let chromaStride = stride >> 1;
	for (let by = 0; by < image.height; by += 8) {
		let reset = true;
		let values = [0, 0, 0];
		for (let bx = 0; bx < image.width; bx += 8) {
			if (!transparentBlock(image, bx, by)) {
				reset = true;
				continue;
			}
			let luma = by * stride + bx;
			let chromaAt = (by >> 1) * chromaStride + (bx >> 1);
			if (reset) {
				values = [y[luma] as number, u[chromaAt] as number, v[chromaAt] as number];
				reset = false;
			}
			for (let row = 0; row < 8; row++) {
				y.fill(values[0] as number, luma + row * stride, luma + row * stride + 8);
			}
			for (let row = 0; row < 4; row++) {
				let at = chromaAt + row * chromaStride;
				u.fill(values[1] as number, at, at + 4);
				v.fill(values[2] as number, at, at + 4);
			}
		}
	}
}
