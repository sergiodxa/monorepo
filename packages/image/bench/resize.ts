/**
 * The `@sdxc/image/resize` benchmark cases, against pica's JavaScript path, jimp and image-js on
 * generated photos, with sharp (libvips) as a native reference: a card photo shrunk into a
 * 420 px slot, a poster reduced to 300 dpi, and a 2× upscale.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { Image as ImageJS } from "image-js";
import { Jimp, ResizeStrategy } from "jimp";
import pica from "pica";
import sharp from "sharp";

import type { BenchCase } from "../../../scripts/bench-images/suite.js";
import type { Image } from "../src/index.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { resize } from "../src/resize/index.js";

/** A deterministic pseudo-random generator returning integers below 256. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state >>> 24;
	};
}

/**
 * An opaque `width × height` photo stand-in: a diagonal colour gradient, a fine grating whose
 * frequency rises across the frame, and a little noise, so every filter does real work.
 */
function photo(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let next = random(width * 31 + height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			let u = x / width;
			let v = y / height;
			let grating = 40 * Math.sin((x * x) / (width * 6) + y / 9);
			let grain = (next() & 15) - 8;
			data[index] = 40 + 160 * u + grating + grain;
			data[index + 1] = 60 + 120 * v + grating * 0.6 + grain;
			data[index + 2] = 200 - 120 * u * v + grain;
			data[index + 3] = 255;
		}
	}
	return { width, height, data };
}

/** pica restricted to its JavaScript resizer: no WebAssembly, workers or `createImageBitmap`. */
const PICA = pica({ features: ["js"] });

/**
 * Scaling `source()` to `width × height` with Lanczos-3 in every library that has it; image-js
 * offers point-sampled interpolation only, so it runs bicubic.
 */
function resizeCase(name: string, source: () => Image, width: number, height: number): BenchCase {
	return defineCase({
		name,
		input: () => {
			let image = source();
			return { image, buffer: Buffer.from(image.data.buffer) };
		},
		libraries: [
			{
				name: "@sdxc/image",
				run: async ({ image }) => {
					let result = await resize(image, { width, height, fit: "fill" }).image();
					if (isFailure(result)) throw result.error;
					return result.data.data;
				},
			},
			{
				name: "pica",
				title: "pica {version} (JS)",
				package: "pica",
				run: ({ image }) =>
					PICA.resizeBuffer({
						src: image.data,
						width: image.width,
						height: image.height,
						toWidth: width,
						toHeight: height,
						filter: "lanczos3",
					}),
			},
			{
				name: "jimp",
				package: "jimp",
				run: ({ image, buffer }) =>
					new Jimp({ width: image.width, height: image.height, data: Buffer.from(buffer) }).resize({
						w: width,
						h: height,
						mode: ResizeStrategy.LANCZOS,
					}).bitmap.data,
			},
			{
				name: "image-js",
				title: "image-js {version} (bicubic)",
				package: "image-js",
				run: ({ image }) =>
					new ImageJS(image.width, image.height, { data: image.data, colorModel: "RGBA" })
						.resize({
							width,
							height,
							preserveAspectRatio: false,
							interpolationType: "bicubic",
						})
						.getRawImage().data,
			},
			{
				name: "sharp resize",
				title: "sharp {version} `resize` (native)",
				package: "sharp",
				native: true,
				run: ({ image, buffer }) =>
					sharp(buffer, { raw: { width: image.width, height: image.height, channels: 4 } })
						.resize(width, height, { kernel: "lanczos3", fit: "fill" })
						.raw()
						.toBuffer(),
			},
		],
	});
}

/** The three resizes. */
export const RESIZE_CASES: BenchCase[] = [
	resizeCase("Resize card photo 1200×800 → 420×280", () => photo(1200, 800), 420, 280),
	resizeCase("Resize poster 4000×3000 → 2756×2067", () => photo(4000, 3000), 2756, 2067),
	resizeCase("Resize upscale 600×400 → 1200×800", () => photo(600, 400), 1200, 800),
];
