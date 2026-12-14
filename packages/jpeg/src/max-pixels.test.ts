/**
 * Tests for `maxPixels` in `decode`: a forged `SOF0` past the limit fails before the frame's
 * coefficients or pixels are allocated, the default admits 100 megapixels, and a caller's
 * limit, `Infinity` included, replaces it; `probe` reports any size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { probe } from "./probe.js";

/** The start of a grayscale baseline file whose `SOF0` declares `width` × `height`. */
function forged(width: number, height: number): Uint8Array {
	return Uint8Array.of(
		0xff,
		0xd8,
		0xff,
		0xc0,
		0,
		11,
		8,
		height >> 8,
		height & 0xff,
		width >> 8,
		width & 0xff,
		1,
		1,
		0x11,
		0,
	);
}

describe("decode maxPixels", () => {
	test("a forged frame past the default fails before allocating it", async () => {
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
