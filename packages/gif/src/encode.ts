/**
 * The `@sdxc/gif/encode` entry point: one image as a GIF. Its colors are kept when they fit in a
 * file, and otherwise reduced by `quantize` of `@sdxc/image`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageCodec } from "@sdxc/image";

import { EncodedImage } from "@sdxc/image";
import { quantize } from "@sdxc/image/transform";
import { isFailure, success } from "@sdxc/result";

import type { GIF } from "./gif.js";

import { checkSides, eachRow, settingsOf, slicerOf, writeImage } from "./encode-job.js";
import { FORMAT } from "./format.js";
import { Palette, pixelsOf, solid } from "./palette.js";
import { control, screen, trailer } from "./writer.js";

/**
 * Encodes pixels as a GIF. Returns at once; the work starts when a reader is called. An image
 * with no more than `colors` is written exactly, except that a pixel under half opacity becomes
 * transparent and any other opaque. A wrong option or image fails the readers.
 *
 * @param input - Straight RGBA pixels, top row first, whole or still decoding
 * @param options - `colors`, `dither`, `signal` and `budget`
 * @returns The readers: `bytes()`, `blob()` and `stream()`
 * @example return new Response(encode(image).stream(), { headers: { "content-type": "image/gif" } })
 */
export function encode(
	input: Image | DecodedImage,
	options: GIF.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	return new EncodedImage(FORMAT, input, options, async (job) => {
		let settings = settingsOf(options);
		if (isFailure(settings)) return settings;
		let { colors, dither } = settings.data;
		let source = await job.image();
		if (isFailure(source)) return source;
		let { data, height, width } = source.data;
		let fits = checkSides(width, height);
		if (isFailure(fits)) return fits;

		let slicer = slicerOf(job);
		let palette = new Palette(colors);
		let numbers = new Uint8Array(width * height);
		let isExact = true;
		let count = (pixels: Uint32Array) => (y: number) => {
			isExact &&= palette.number(pixels, numbers, y * width, (y + 1) * width);
		};
		let pixels = pixelsOf(data);
		let counted = await eachRow(slicer, { width, height }, count(pixels));
		if (isFailure(counted)) return counted;
		if (!isExact) {
			let { budget, signal } = job;
			let flat = new Uint8ClampedArray(pixels.map(solid).buffer);
			let reduced = await quantize(
				{ width, height, data: flat },
				{ colors, dither, budget, signal },
			).image();
			if (isFailure(reduced)) return reduced;
			palette = new Palette(colors);
			isExact = true;
			let chosen = pixelsOf(reduced.data.data);
			let recounted = await eachRow(slicer, { width, height }, count(chosen));
			if (isFailure(recounted)) return recounted;
		}

		let { depth, transparent } = palette;
		job.write(screen(width, height, palette));
		if (transparent >= 0) job.write(control({ delay: 0, isCleared: false, transparent }));
		let area = { x: 0, y: 0, width, height };
		let written = await writeImage(job, slicer, area, { depth, numbers });
		if (isFailure(written)) return written;
		job.write(trailer());
		return success(undefined);
	});
}
