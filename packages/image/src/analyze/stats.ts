/**
 * Exact statistics over every pixel: the average color, per-channel and luma histograms, and
 * whether an image is fully opaque. Each reads the source band by band as it decodes, so none
 * holds more than the decode already does, and `isOpaque` stops at the first see-through pixel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec, ImageError } from "../image.js";

import { scan } from "./scan.js";

/** An sRGB color with 8-bit channels. */
export interface Color {
	r: number;
	g: number;
	b: number;
}

/** The average of an image: its color weighted by coverage, and its mean alpha. */
export interface AverageColor extends Color {
	/** Mean alpha, 0 (every pixel transparent) to 255 (every pixel opaque). */
	a: number;
}

/** 256 bins per channel, counting every pixel, transparent ones included. */
export interface Histogram {
	red: Uint32Array;
	green: Uint32Array;
	blue: Uint32Array;
	alpha: Uint32Array;
	/** Rec. 709 luma of the straight color, `0.2126 R + 0.7152 G + 0.0722 B`. */
	luma: Uint32Array;
}

/**
 * The mean color of every pixel, each weighted by its alpha so transparent pixels count for
 * nothing, averaged in sRGB as `sharp`'s `stats()` and CSS do; a fully transparent image
 * averages to `{ r: 0, g: 0, b: 0, a: 0 }`.
 *
 * @example let { r, g, b } = (await averageColor(card)).data;
 */
export async function averageColor(
	source: Image | DecodedImage,
	options?: ImageCodec.RunOptions,
): Promise<Result<AverageColor, ImageError>> {
	let red = 0;
	let green = 0;
	let blue = 0;
	let alpha = 0;
	let pixels = 0;
	let scanned = await scan(source, options, {
		start(width, height) {
			pixels = width * height;
		},
		band({ data }) {
			let r = 0;
			let g = 0;
			let b = 0;
			let a = 0;
			for (let index = 0; index < data.length; index += 4) {
				let weight = data[index + 3] as number;
				r += (data[index] as number) * weight;
				g += (data[index + 1] as number) * weight;
				b += (data[index + 2] as number) * weight;
				a += weight;
			}
			red += r;
			green += g;
			blue += b;
			alpha += a;
		},
	});
	if (isFailure(scanned)) return scanned;
	if (alpha === 0) return success({ r: 0, g: 0, b: 0, a: 0 });
	return success({
		r: Math.round(red / alpha),
		g: Math.round(green / alpha),
		b: Math.round(blue / alpha),
		a: Math.round(alpha / pixels),
	});
}

/**
 * How many pixels hold each value of red, green, blue, alpha and luma, counted over every
 * pixel; a bin's count divided by `width * height` is that value's share.
 *
 * @example let dark = (await histogram(photo)).data.luma.slice(0, 32).reduce((a, b) => a + b);
 */
export async function histogram(
	source: Image | DecodedImage,
	options?: ImageCodec.RunOptions,
): Promise<Result<Histogram, ImageError>> {
	let bins: Histogram = {
		red: new Uint32Array(256),
		green: new Uint32Array(256),
		blue: new Uint32Array(256),
		alpha: new Uint32Array(256),
		luma: new Uint32Array(256),
	};
	let { red, green, blue, alpha, luma } = bins;
	let scanned = await scan(source, options, {
		start() {},
		band({ data }) {
			for (let index = 0; index < data.length; index += 4) {
				let r = data[index] as number;
				let g = data[index + 1] as number;
				let b = data[index + 2] as number;
				red[r] = (red[r] as number) + 1;
				green[g] = (green[g] as number) + 1;
				blue[b] = (blue[b] as number) + 1;
				let a = data[index + 3] as number;
				alpha[a] = (alpha[a] as number) + 1;
				let y = (r * 13_933 + g * 46_871 + b * 4_732 + 32_768) >> 16;
				luma[y] = (luma[y] as number) + 1;
			}
		},
	});
	if (isFailure(scanned)) return scanned;
	return success(bins);
}

/**
 * Whether every pixel's alpha is 255. Reading stops at the first pixel that is not, and a
 * decode whose header declares no alpha channel answers `true` from the header alone, without
 * decoding a pixel.
 *
 * @example if ((await isOpaque(upload)).data) return jpeg.encode(upload);
 */
export async function isOpaque(
	source: Image | DecodedImage,
	options?: ImageCodec.RunOptions,
): Promise<Result<boolean, ImageError>> {
	let opaque = true;
	let scanned = await scan(source, options, {
		start(_width, _height, alpha) {
			return !alpha;
		},
		band({ data }) {
			for (let index = 3; index < data.length; index += 4) {
				if (data[index] !== 255) {
					opaque = false;
					return true;
				}
			}
			return false;
		},
	});
	if (isFailure(scanned)) return scanned;
	return success(opaque);
}
