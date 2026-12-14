/**
 * The ThumbHash of an image: a box downscale to fit 100 × 100, fed band by band, then the
 * reference encoder's arithmetic, so the bytes match the `thumbhash` npm package's
 * `rgbaToThumbHash` for the same downscaled pixels, and for any image that already fits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec, ImageError } from "../image.js";

import { BoxGrid } from "./grid.js";
import { scan } from "./scan.js";

/** The largest side ThumbHash's reference encoder accepts. */
const MAX_SIDE = 100;

/** One channel's DCT: the DC term, the AC terms normalised to 0–1, and their scale. */
interface Channel {
	dc: number;
	ac: number[];
	scale: number;
}

/**
 * The image's ThumbHash, 5 to 25 bytes. An image wider or taller than 100 pixels is first
 * box-averaged to fit 100 × 100 at its aspect ratio (each side at least 1), weighting color by
 * alpha, the downscale the format's authors recommend; a smaller image is hashed as it is.
 *
 * @example let hash = btoa(String.fromCharCode(...(await thumbhash(photo)).data));
 */
export async function thumbhash(
	source: Image | DecodedImage,
	options?: ImageCodec.RunOptions,
): Promise<Result<Uint8Array, ImageError>> {
	let small: Image | undefined;
	let grid: BoxGrid | undefined;
	let scanned = await scan(source, options, {
		start(width, height) {
			let size = thumbnailSize(width, height);
			if (size.width === width && size.height === height) {
				small = { width, height, data: new Uint8ClampedArray(width * height * 4) };
			} else {
				grid = new BoxGrid(width, height, size.width, size.height);
			}
		},
		band(band) {
			if (small) small.data.set(band.data, band.y * band.width * 4);
			else grid?.add(band);
		},
	});
	if (isFailure(scanned)) return scanned;
	let pixels = small ?? (grid && { width: grid.columns, height: grid.rows, data: grid.rgba() });
	if (!pixels) return success(new Uint8Array(0));
	return success(encodeThumbHash(pixels.width, pixels.height, pixels.data));
}

/** The size the reference encoder is given: the image itself when it fits 100 × 100. */
export function thumbnailSize(width: number, height: number): { width: number; height: number } {
	if (width <= MAX_SIDE && height <= MAX_SIDE) return { width, height };
	let scale = MAX_SIDE / Math.max(width, height);
	return {
		width: Math.max(1, Math.min(MAX_SIDE, Math.round(width * scale))),
		height: Math.max(1, Math.min(MAX_SIDE, Math.round(height * scale))),
	};
}

/**
 * ThumbHash's encoder over straight RGBA at most 100 × 100, with the reference's operations
 * in the reference's order, so every rounding matches.
 */
export function encodeThumbHash(w: number, h: number, rgba: ArrayLike<number>): Uint8Array {
	let average = averageOf(w, h, rgba);
	let hasAlpha = average.a < w * h;
	let lLimit = hasAlpha ? 5 : 7;
	let lx = Math.max(1, Math.round((lLimit * w) / Math.max(w, h)));
	let ly = Math.max(1, Math.round((lLimit * h) / Math.max(w, h)));
	let planes = toLPQA(w, h, rgba, average);
	let l = encodeChannel(planes.l, w, h, Math.max(3, lx), Math.max(3, ly));
	let p = encodeChannel(planes.p, w, h, 3, 3);
	let q = encodeChannel(planes.q, w, h, 3, 3);
	let a = hasAlpha ? encodeChannel(planes.a, w, h, 5, 5) : undefined;
	let isLandscape = w > h;
	let header24 =
		Math.round(63 * l.dc) |
		(Math.round(31.5 + 31.5 * p.dc) << 6) |
		(Math.round(31.5 + 31.5 * q.dc) << 12) |
		(Math.round(31 * l.scale) << 18) |
		(Number(hasAlpha) << 23);
	let header16 =
		(isLandscape ? ly : lx) |
		(Math.round(63 * p.scale) << 3) |
		(Math.round(63 * q.scale) << 9) |
		(Number(isLandscape) << 15);
	let channels = a ? [l, p, q, a] : [l, p, q];
	let acStart = hasAlpha ? 6 : 5;
	let acCount = channels.reduce((total, channel) => total + channel.ac.length, 0);
	let hash = new Uint8Array(acStart + Math.ceil(acCount / 2));
	hash.set([header24 & 255, (header24 >> 8) & 255, header24 >> 16, header16 & 255, header16 >> 8]);
	if (a) hash[5] = Math.round(15 * a.dc) | (Math.round(15 * a.scale) << 4);
	let acIndex = 0;
	for (let channel of channels) {
		for (let f of channel.ac) {
			let at = acStart + (acIndex >> 1);
			hash[at] = (hash[at] as number) | (Math.round(15 * f) << ((acIndex++ & 1) << 2));
		}
	}
	return hash;
}

/** The alpha-weighted average color, 0–1 per channel, and the summed alpha. */
function averageOf(
	w: number,
	h: number,
	rgba: ArrayLike<number>,
): { r: number; g: number; b: number; a: number } {
	let r = 0;
	let g = 0;
	let b = 0;
	let a = 0;
	for (let i = 0, j = 0; i < w * h; i++, j += 4) {
		let alpha = (rgba[j + 3] as number) / 255;
		r += (alpha / 255) * (rgba[j] as number);
		g += (alpha / 255) * (rgba[j + 1] as number);
		b += (alpha / 255) * (rgba[j + 2] as number);
		a += alpha;
	}
	if (a) {
		r /= a;
		g /= a;
		b /= a;
	}
	return { r, g, b, a };
}

/** Luminance, yellow–blue, red–green and alpha planes, each pixel composited on the average. */
function toLPQA(
	w: number,
	h: number,
	rgba: ArrayLike<number>,
	average: { r: number; g: number; b: number },
): { l: Float64Array; p: Float64Array; q: Float64Array; a: Float64Array } {
	let l = new Float64Array(w * h);
	let p = new Float64Array(w * h);
	let q = new Float64Array(w * h);
	let a = new Float64Array(w * h);
	for (let i = 0, j = 0; i < w * h; i++, j += 4) {
		let alpha = (rgba[j + 3] as number) / 255;
		let r = average.r * (1 - alpha) + (alpha / 255) * (rgba[j] as number);
		let g = average.g * (1 - alpha) + (alpha / 255) * (rgba[j + 1] as number);
		let b = average.b * (1 - alpha) + (alpha / 255) * (rgba[j + 2] as number);
		l[i] = (r + g + b) / 3;
		p[i] = (r + g) / 2 - b;
		q[i] = r - g;
		a[i] = alpha;
	}
	return { l, p, q, a };
}

/** The DCT terms of `channel` inside ThumbHash's triangle of `nx` × `ny` frequencies. */
function encodeChannel(
	channel: Float64Array,
	w: number,
	h: number,
	nx: number,
	ny: number,
): Channel {
	let dc = 0;
	let ac: number[] = [];
	let scale = 0;
	let fx = new Float64Array(w);
	for (let cy = 0; cy < ny; cy++) {
		for (let cx = 0; cx * ny < nx * (ny - cy); cx++) {
			let f = 0;
			for (let x = 0; x < w; x++) fx[x] = Math.cos((Math.PI / w) * cx * (x + 0.5));
			for (let y = 0; y < h; y++) {
				let fy = Math.cos((Math.PI / h) * cy * (y + 0.5));
				for (let x = 0; x < w; x++) f += (channel[x + y * w] as number) * (fx[x] as number) * fy;
			}
			f /= w * h;
			if (cx || cy) {
				ac.push(f);
				scale = Math.max(scale, Math.abs(f));
			} else {
				dc = f;
			}
		}
	}
	if (scale) for (let i = 0; i < ac.length; i++) ac[i] = 0.5 + (0.5 / scale) * (ac[i] as number);
	return { dc, ac, scale };
}
