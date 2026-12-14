/**
 * Tests for indexed output: which images `encode` writes through a palette, the `IHDR`, `PLTE`
 * and `tRNS` it writes for them, and that every such file reads back pixel for pixel through
 * this package's decoder, pngjs and fast-png.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { decoded, DecodedImage, EncodedImage, ImageError } from "@sdxc/image";
import { quantize } from "@sdxc/image/transform";
import { isFailure, success, unwrap } from "@sdxc/result";
import * as fastPNG from "fast-png";
import { PNG as PNGJS } from "pngjs";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";
import { encode } from "./encode.js";

/** A `width` × `height` image cycling through `colors`, each `[r, g, b, a]`, pixel by pixel. */
function cycle(width: number, height: number, colors: number[][]): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let pixel = 0; pixel < width * height; pixel++) {
		data.set(
			colors[(pixel * 7 + Math.floor(pixel / width)) % colors.length] as number[],
			pixel * 4,
		);
	}
	return { width, height, data };
}

/** `count` distinct opaque colors. */
function opaque(count: number): number[][] {
	return Array.from({ length: count }, (_, index) => [index & 0xff, (index * 3) >> 8, 90, 255]);
}

/** A deterministic noisy image with a translucent and a transparent band, far over 256 colors. */
function noisy(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let state = 9;
	for (let index = 0; index < data.length; index++) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		data[index] = state >>> 24;
	}
	for (let pixel = 0; pixel < width * height; pixel++) {
		let y = Math.floor(pixel / width);
		data[pixel * 4 + 3] = [0, 128, 255][Math.min(2, Math.floor((y * 4) / height))] as number;
	}
	return { width, height, data };
}

/** Every chunk of a file, by type, in file order. */
function chunks(bytes: Uint8Array): { type: string; data: Uint8Array }[] {
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let found = [];
	for (let offset = 8; offset < bytes.length;) {
		let length = view.getUint32(offset);
		let type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
		found.push({ type, data: bytes.subarray(offset + 8, offset + 8 + length) });
		offset += 12 + length;
	}
	return found;
}

/** The file `encode` wrote, failing the test on an encode error. */
async function file(encoded: EncodedImage): Promise<Uint8Array> {
	return unwrap(await encoded.bytes(), (error) => {
		throw error;
	});
}

/** `bytes` decoded by this package, failing the test on a decode error. */
async function pixels(bytes: Uint8Array): Promise<Image> {
	return unwrap(await decode(bytes).image(), (error) => {
		throw error;
	});
}

/** `bytes` decoded by fast-png, expanded from indices to RGBA. */
function fastPixels(bytes: Uint8Array): Uint8Array {
	let png = fastPNG.decode(bytes);
	let expanded = fastPNG.convertIndexedToRgb(png);
	if (expanded.length === png.width * png.height * 4) return Uint8Array.from(expanded);
	let rgba = new Uint8Array((expanded.length / 3) * 4);
	for (let pixel = 0; pixel < expanded.length / 3; pixel++) {
		rgba.set(expanded.subarray(pixel * 3, pixel * 3 + 3), pixel * 4);
		rgba[pixel * 4 + 3] = 255;
	}
	return rgba;
}

/** Asserts that `bytes` reads back as `image` through all three decoders. */
async function expectPixels(bytes: Uint8Array, image: Image): Promise<void> {
	expect((await pixels(bytes)).data).toEqual(image.data);
	expect(new Uint8Array(PNGJS.sync.read(Buffer.from(bytes)).data)).toEqual(
		new Uint8Array(image.data.buffer),
	);
	expect(fastPixels(bytes)).toEqual(new Uint8Array(image.data.buffer));
}

/** A decode of `image` that publishes `rows` rows at a time, yielding between batches. */
function streamed(image: Image, rows: number): DecodedImage {
	return new DecodedImage("test", undefined, undefined, async (job) => {
		let resumed = await job.header(
			{ format: "test", width: image.width, height: image.height, alpha: true },
			image,
		);
		if (isFailure(resumed)) return resumed;
		for (let y = rows; y < image.height + rows; y += rows) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			job.rows(y);
		}
		return success(undefined);
	});
}

describe("indexed encode", () => {
	test.each([
		[2, 1],
		[3, 2],
		[4, 2],
		[5, 4],
		[16, 4],
		[17, 8],
		[256, 8],
	])("%i opaque colors are written at %i bits per pixel with no tRNS", async (count, depth) => {
		let image = cycle(37, 29, opaque(count));
		let bytes = await file(encode(image));
		expect(bytes[24]).toBe(depth);
		expect(bytes[25]).toBe(3);
		let found = chunks(bytes);
		expect(found.map((chunk) => chunk.type)).toEqual(["IHDR", "PLTE", "IDAT", "IEND"]);
		expect(found[1]?.data.length).toBe(count * 3);
		await expectPixels(bytes, image);
	});

	test("tRNS lists only the translucent entries, which come first in the palette", async () => {
		let colors = [
			[10, 20, 30, 255],
			[0, 0, 0, 0],
			[200, 100, 50, 255],
			[40, 80, 120, 128],
			[1, 2, 3, 255],
		];
		let image = cycle(9, 9, colors);
		let bytes = await file(encode(image));
		let found = chunks(bytes);
		expect(found.map((chunk) => chunk.type)).toEqual(["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);
		expect([...(found[2]?.data ?? [])].sort((left, right) => left - right)).toEqual([0, 128]);
		expect(bytes[24]).toBe(4);
		await expectPixels(bytes, image);
	});

	test("an image of 257 colors stays truecolor", async () => {
		let image = cycle(40, 40, opaque(257));
		let bytes = await file(encode(image));
		expect(bytes[25]).toBe(2);
		expect((await pixels(bytes)).data).toEqual(image.data);
	});

	test("palette: false and alpha: keep write truecolor", async () => {
		let image = cycle(8, 8, opaque(4));
		expect((await file(encode(image, { palette: false })))[25]).toBe(2);
		expect((await file(encode(image, { alpha: "keep" })))[25]).toBe(6);
	});

	test("a palette other than a boolean fails the readers", async () => {
		let result = await encode(cycle(2, 2, opaque(2)), { palette: "yes" as never }).bytes();
		if (!isFailure(result)) throw new Error("Expected the encode to fail");
		expect(result.error).toBeInstanceOf(ImageError);
		expect(result.error).toMatchObject({ code: "unsupported" });
		expect(result.error.message).toContain("options.palette");
	});

	test("a decoding source of few colors is written indexed once its rows are in", async () => {
		let image = cycle(30, 20, opaque(9));
		let bytes = await file(encode(streamed(image, 3)));
		expect(bytes[25]).toBe(3);
		expect(bytes).toEqual(await file(encode(image)));
	});

	test("a decoding source of many colors is written truecolor from its first band", async () => {
		let image = noisy(30, 20);
		let bytes = await file(encode(streamed(image, 3)));
		expect(bytes[25]).toBe(6);
		expect((await pixels(bytes)).data).toEqual(image.data);
	});

	test("a quantized image reads back exactly as quantized", async () => {
		let quantized = unwrap(await quantize(noisy(64, 48), { colors: 32 }).image(), (error) => {
			throw error;
		});
		let bytes = await file(encode(quantize(noisy(64, 48), { colors: 32 })));
		expect(bytes[25]).toBe(3);
		await expectPixels(bytes, quantized);
	});

	test("an abort while colors are counted fails the readers", async () => {
		let controller = new AbortController();
		let encoded = encode(decoded(cycle(400, 400, opaque(3))), {
			signal: controller.signal,
			budget: 0,
		});
		let result = encoded.bytes();
		controller.abort();
		let settled = await result;
		if (!isFailure(settled)) throw new Error("Expected the encode to fail");
		expect(settled.error.code).toBe("aborted");
	});
});
