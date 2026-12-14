/**
 * The `@sdxc/image/transcode` benchmark cases: one call against the chained decode, resize and
 * encode it replaces, on a JPEG photo written as a smaller WebP and a PNG card written as a
 * JPEG, with sharp's own pipeline (libvips) as a native reference.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { unwrap } from "@sdxc/result";
import { webp } from "@sdxc/webp";
import sharp from "sharp";

import type { BenchCase } from "../../../scripts/bench-images/suite.js";
import type { Image } from "../src/index.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { resize } from "../src/resize/index.js";
import { transcode } from "../src/transcode/index.js";

/** The WebP options every library writes the photo with. */
const WEBP = { quality: 75, effort: 1 };

/** An opaque photo stand-in: gradients, a rising grating and grain, so every codec works. */
function photo(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let state = width * 31 + height;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
			let grain = ((state >>> 24) & 15) - 8;
			let grating = 40 * Math.sin((x * x) / (width * 6) + y / 9);
			let index = (y * width + x) * 4;
			data[index] = 40 + (160 * x) / width + grating + grain;
			data[index + 1] = 60 + (120 * y) / height + grating * 0.6 + grain;
			data[index + 2] = 200 - (120 * x * y) / (width * height) + grain;
			data[index + 3] = 255;
		}
	}
	return { width, height, data };
}

/** A JPEG photo resized to 1200 px wide and written as WebP. */
function photoCase(): BenchCase {
	return defineCase({
		name: "transcode JPEG 2400×1600 → WebP 1200 px",
		input: async () => unwrap(await jpeg.encode(photo(2400, 1600), { quality: 85 }).bytes()),
		libraries: [
			{
				name: "@sdxc/image",
				run: async (bytes) =>
					unwrap(
						await transcode(bytes, {
							from: jpeg,
							to: webp,
							operations: [["resize", { width: 1200 }]],
							encode: WEBP,
						}).bytes(),
					),
			},
			{
				name: "@sdxc/image chained",
				title: "@sdxc/image chained calls",
				run: async (bytes) =>
					unwrap(await webp.encode(resize(jpeg.decode(bytes), { width: 1200 }), WEBP).bytes()),
			},
			{
				name: "sharp transform",
				title: "sharp {version} (native)",
				package: "sharp",
				native: true,
				run: (bytes) => sharp(bytes).resize({ width: 1200 }).webp({ quality: 75 }).toBuffer(),
			},
		],
	});
}

/** A PNG card written as a JPEG. */
function cardCase(): BenchCase {
	return defineCase({
		name: "transcode PNG 1200×630 → JPEG",
		input: async () => unwrap(await png.encode(photo(1200, 630)).bytes()),
		libraries: [
			{
				name: "@sdxc/image",
				run: async (bytes) => unwrap(await transcode(bytes, { from: png, to: jpeg }).bytes()),
			},
			{
				name: "@sdxc/image chained",
				title: "@sdxc/image chained calls",
				run: async (bytes) => unwrap(await jpeg.encode(png.decode(bytes)).bytes()),
			},
			{
				name: "sharp transform",
				title: "sharp {version} (native)",
				package: "sharp",
				native: true,
				run: (bytes) => sharp(bytes).jpeg().toBuffer(),
			},
		],
	});
}

/** The transcode cases. */
export const TRANSCODE_CASES: BenchCase[] = [photoCase(), cardCase()];
