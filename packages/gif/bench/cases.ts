/**
 * Every case the GIF benchmarks time: reading every frame of an animation against omggif and
 * gifuct-js, and writing one from RGBA pixels against gifenc. `vp test bench` and
 * `bun run bench --only gif` both read this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BenchCase, Suite } from "@sdxc/bench";
import type { Image } from "@sdxc/image";

import { defineCase } from "@sdxc/bench";
import { isFailure } from "@sdxc/result";
import { applyPalette, GIFEncoder, quantize } from "gifenc";
import { decompressFrames, parseGIF } from "gifuct-js";
import { GifReader } from "omggif";

import { decodeAnimation } from "../src/decode-animation.js";
import { encodeAnimation } from "../src/encode-animation.js";

import { gradients, pixelArt } from "./fixtures.js";

/** How many frames each animation has. */
const FRAMES = 12;

/** The file this package writes for some images, with the nearest colors as gifenc does. */
async function write(images: ReadonlyArray<Image>): Promise<Uint8Array<ArrayBuffer>> {
	let frames = images.map((image) => ({ image, duration: 80 }));
	let file = await encodeAnimation({ frames }, { dither: false }).bytes();
	if (isFailure(file)) throw file.error;
	return file.data;
}

/** Every frame as whole RGBA images. gifuct-js answers only what changed, drawn here on a canvas. */
function decodeCase(name: string, images: () => Image[]): BenchCase {
	return defineCase({
		name,
		input: () => write(images()),
		libraries: [
			{
				name: "@sdxc/gif",
				run: async (bytes) => {
					let animation = await decodeAnimation(bytes);
					if (isFailure(animation)) throw animation.error;
					return animation.data.frames.map(({ image }) => image.data);
				},
			},
			{
				name: "omggif",
				package: "omggif",
				run: (bytes) => {
					let reader = new GifReader(bytes);
					let canvas = new Uint8ClampedArray(reader.width * reader.height * 4);
					return Array.from({ length: reader.numFrames() }, (_, index) => {
						reader.decodeAndBlitFrameRGBA(index, canvas);
						return canvas.slice();
					});
				},
			},
			{
				name: "gifuct-js",
				package: "gifuct-js",
				run: (bytes) => {
					let file = parseGIF(bytes.buffer);
					let canvas = new Uint32Array(file.lsd.width * file.lsd.height);
					return decompressFrames(file, true).map(({ dims, patch }) => {
						let pixels = new Uint32Array(patch.buffer);
						for (let y = 0; y < dims.height; y++)
							for (let x = 0; x < dims.width; x++) {
								let pixel = pixels[y * dims.width + x]!;
								if (pixel !== 0) canvas[(dims.top + y) * file.lsd.width + dims.left + x] = pixel;
							}
						return new Uint8ClampedArray(canvas.slice().buffer);
					});
				},
			},
		],
	});
}

/** An animated file from RGBA images, choosing its colors. */
function encodeCase(name: string, images: () => Image[]): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: images,
		libraries: [
			{ name: "@sdxc/gif", run: write },
			{
				name: "gifenc",
				package: "gifenc",
				run: (frames) => {
					let encoder = GIFEncoder();
					for (let { data, height, width } of frames) {
						let palette = quantize(data, 256);
						let index = applyPalette(data, palette);
						encoder.writeFrame(index, width, height, { palette, delay: 80 });
					}
					encoder.finish();
					return encoder.bytes();
				},
			},
		],
	});
}

/** The decode and encode cases, one table per runtime, each of 12 frames of 480×270. */
export const SUITE: Suite = {
	layout: "tables",
	verify: (output, reference) => {
		if (!Array.isArray(output) || !Array.isArray(reference)) return undefined;
		let expected = reference as Uint8ClampedArray[];
		let isEqual = (output as Uint8ClampedArray[]).every((frame, index) =>
			frame.every((byte, at) => byte === expected[index]?.[at]),
		);
		return isEqual ? undefined : "different pixels";
	},
	cases: [
		decodeCase("decode pixel art", () => pixelArt(FRAMES)),
		decodeCase("decode gradients", () => gradients(FRAMES)),
		encodeCase("encode pixel art", () => pixelArt(FRAMES)),
		encodeCase("encode gradients", () => gradients(FRAMES)),
	],
};
