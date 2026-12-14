/**
 * The `quantize` benchmark cases: reducing a photo, a JPEG social card and a card with a
 * translucent badge to 256 colors and writing an indexed PNG, against image-q, the
 * pure-JavaScript quantizer, and `sharp`'s libimagequant as the native reference.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

import { unwrap } from "@sdxc/result";
import * as imageQ from "image-q";
import sharp from "sharp";

import type { BenchCase } from "../../../scripts/bench-images/suite.js";
import type { Image } from "../src/index.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { card, photo } from "../../png/bench/fixtures.js";
import { encode } from "../../png/src/encode.js";
import { quantize } from "../src/transform/index.js";

/** A photographic social card, decoded once by `sharp` into RGBA. */
async function jpegCard(): Promise<Image> {
	let path = new URL("../../jpeg/bench/fixtures/card-progressive.jpg", import.meta.url);
	let { data, info } = await sharp(readFileSync(path))
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	let pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
	return { width: info.width, height: info.height, data: pixels };
}

/** `image` written as a PNG by this package, indexed when its colors fit a palette. */
async function png(image: Image): Promise<Uint8Array> {
	return unwrap(await encode(image).bytes());
}

/**
 * Quantizing `image()` to 256 colors with Floyd–Steinberg dithering and writing the PNG: image-q
 * (Wu's quantizer, its default) writes through this package's encoder, `sharp` through libpng.
 */
function quantizeCase(name: string, image: () => Image | Promise<Image>): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: image,
		libraries: [
			{
				name: "@sdxc/image",
				run: async (input) =>
					await png(unwrap(await quantize(input, { budget: Infinity }).image())),
			},
			{
				name: "image-q",
				package: "image-q",
				run: async (input) => {
					let points = imageQ.utils.PointContainer.fromUint8Array(
						new Uint8Array(input.data.buffer, input.data.byteOffset, input.data.length),
						input.width,
						input.height,
					);
					let palette = imageQ.buildPaletteSync([points], { colors: 256 });
					let mapped = imageQ.applyPaletteSync(points, palette).toUint8Array();
					return await png({ ...input, data: new Uint8ClampedArray(mapped.buffer) });
				},
			},
			{
				name: "sharp palette",
				title: "sharp {version} palette (libimagequant, native)",
				package: "sharp",
				native: true,
				run: async (input) =>
					new Uint8Array(
						await sharp(Buffer.from(input.data.buffer, input.data.byteOffset, input.data.length), {
							raw: { width: input.width, height: input.height, channels: 4 },
						})
							.png({ palette: true, colors: 256, dither: 1 })
							.toBuffer(),
					),
			},
		],
	});
}

/** The quantize cases. */
export const QUANTIZE_CASES: BenchCase[] = [
	quantizeCase("quantize photo 2400×1029", photo),
	quantizeCase("quantize JPEG card 1200×630", jpegCard),
	quantizeCase("quantize card RGBA 1200×630", () => card(true)),
];
