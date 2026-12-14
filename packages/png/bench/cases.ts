/**
 * Every case the PNG benchmarks time, against fast-png, UPNG.js and pngjs on the same generated
 * files: decoding six layouts to RGBA and encoding three images losslessly. `vp test bench` and
 * `bun run bench:images` both read this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { isFailure } from "@sdxc/result";
import * as fastPNG from "fast-png";
import { PNG as PNGJS } from "pngjs";
import UPNG from "upng-js";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { decode } from "../src/decode.js";
import { encode } from "../src/encode.js";

import { card, eightBit, paletted, photo, sixteenBit } from "./fixtures.js";

/** The pixels without their alpha bytes, for encoders that take the channels they write. */
function withoutAlpha(data: Uint8ClampedArray): Uint8Array {
	let rgb = new Uint8Array((data.length / 4) * 3);
	for (let pixel = 0, target = 0; pixel < data.length; pixel += 4, target += 3) {
		rgb[target] = data[pixel] as number;
		rgb[target + 1] = data[pixel + 1] as number;
		rgb[target + 2] = data[pixel + 2] as number;
	}
	return rgb;
}

/** Whether every alpha byte is 255, the test every encoder here makes before dropping alpha. */
function opaque(data: Uint8ClampedArray): boolean {
	for (let index = 3; index < data.length; index += 4) if (data[index] !== 255) return false;
	return true;
}

/**
 * Decoding `file()` to pixels with each library: fast-png returns raw samples without
 * expanding them to RGBA, UPNG.js and pngjs return RGBA as this package does.
 */
function decodeCase(name: string, file: () => Uint8Array): BenchCase {
	return defineCase({
		name,
		input: () => {
			let bytes = file();
			return { bytes, buffer: Buffer.from(bytes), arrayBuffer: bytes.slice().buffer };
		},
		libraries: [
			{
				name: "@sdxc/png",
				run: async ({ bytes }) => {
					let result = await decode(bytes).image();
					if (isFailure(result)) throw result.error;
					return result.data.data;
				},
			},
			{ name: "fast-png", package: "fast-png", run: ({ bytes }) => fastPNG.decode(bytes).data },
			{
				name: "UPNG.js",
				package: "upng-js",
				run: ({ arrayBuffer }) => UPNG.toRGBA8(UPNG.decode(arrayBuffer)),
			},
			{ name: "pngjs", package: "pngjs", run: ({ buffer }) => PNGJS.sync.read(buffer).data },
		],
	});
}

/**
 * Encoding `image()` losslessly with each library, each writing RGB when the image is opaque;
 * every call returns the file so the size table compares what each one writes.
 */
function encodeCase(name: string, image: () => Image): BenchCase {
	return defineCase({
		name,
		encodes: true,
		input: () => {
			let pixels = image();
			let isOpaque = opaque(pixels.data);
			return {
				image: pixels,
				isOpaque,
				samples: isOpaque ? withoutAlpha(pixels.data) : new Uint8Array(pixels.data.buffer),
				rgba: pixels.data.slice().buffer,
				pngjs: Object.assign(new PNGJS({ width: pixels.width, height: pixels.height }), {
					data: Buffer.from(pixels.data.buffer),
				}),
			};
		},
		libraries: [
			{
				name: "@sdxc/png",
				run: async (input) => {
					let result = await encode(input.image).bytes();
					if (isFailure(result)) throw result.error;
					return result.data;
				},
			},
			{
				name: "fast-png",
				package: "fast-png",
				run: (input) =>
					fastPNG.encode({
						width: input.image.width,
						height: input.image.height,
						data: input.samples,
						channels: input.isOpaque ? 3 : 4,
					}),
			},
			{
				name: "UPNG.js",
				package: "upng-js",
				run: (input) =>
					new Uint8Array(UPNG.encode([input.rgba], input.image.width, input.image.height, 0)),
			},
			{
				name: "pngjs",
				package: "pngjs",
				run: (input) =>
					new Uint8Array(PNGJS.sync.write(input.pngjs, { colorType: input.isOpaque ? 2 : 6 })),
			},
		],
	});
}

/** The decode and encode cases, one table per runtime, the cards 1200×630. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		decodeCase("decode card RGBA", () => eightBit(card(true), 4, false)),
		decodeCase("decode card RGB", () => eightBit(card(false), 3, false)),
		decodeCase("decode photo 2400×1029", () => eightBit(photo(), 3, false)),
		decodeCase("decode card palette", () => paletted(card(false))),
		decodeCase("decode card RGBA Adam7", () => eightBit(card(true), 4, true)),
		decodeCase("decode card RGB 16-bit", () => sixteenBit(card(false))),
		encodeCase("encode card RGBA", () => card(true)),
		encodeCase("encode card RGB", () => card(false)),
		encodeCase("encode photo 2400×1029", photo),
	],
};
