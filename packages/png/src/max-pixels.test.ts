/**
 * Tests for `maxPixels` in `decode`: a forged `IHDR` past the limit fails before the image is
 * allocated, the default admits 100 megapixels, and a caller's limit, `Infinity` included,
 * replaces it; `probe` reports any size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { SIGNATURE, writeChunk } from "./chunks.js";
import { probe } from "./codec.js";
import { decode } from "./decode.js";
import { encode } from "./encode.js";

/** A file whose `IHDR` declares `width` × `height` RGBA, followed by one byte of image data. */
function forged(width: number, height: number): Uint8Array {
	let header = new Uint8Array(13);
	new DataView(header.buffer).setUint32(0, width);
	new DataView(header.buffer).setUint32(4, height);
	header.set([8, 6, 0, 0, 0], 8);
	return Uint8Array.from([
		...SIGNATURE,
		...writeChunk("IHDR", header),
		...writeChunk("IDAT", Uint8Array.of(0x78)),
	]);
}

describe("decode maxPixels", () => {
	test("a forged header past the default fails before allocating the image", async () => {
		let before = process.memoryUsage().arrayBuffers;
		let result = await decode(forged(12_000, 12_000)).info();
		let grown = process.memoryUsage().arrayBuffers - before;
		expect(isFailure(result) && [result.error.code, result.error.message]).toEqual([
			"unsupported",
			"12000×12000 exceeds maxPixels 100000000",
		]);
		expect(grown).toBeLessThan(16 * 1024 * 1024);
		expect(isSuccess(probe(forged(12_000, 12_000)))).toBe(true);
	});

	test("the default admits 100 megapixels and Infinity lifts the limit", async () => {
		{
			await using decoded = decode(forged(10_000, 10_000));
			expect(isSuccess(await decoded.info())).toBe(true);
		}
		{
			await using decoded = decode(forged(12_000, 12_000), { maxPixels: Infinity });
			expect(isSuccess(await decoded.info())).toBe(true);
		}
	});

	test("a caller's limit replaces the default", async () => {
		let image = { width: 2, height: 2, data: new Uint8ClampedArray(16).fill(200) };
		let bytes = await encode(image).bytes();
		if (isFailure(bytes)) throw bytes.error;
		let refused = await decode(bytes.data, { maxPixels: 3 }).image();
		expect(isFailure(refused) && refused.error.message).toBe("2×2 exceeds maxPixels 3");
		expect(isSuccess(await decode(bytes.data, { maxPixels: 4 }).image())).toBe(true);
	});
});
