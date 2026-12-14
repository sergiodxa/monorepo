/**
 * Tests for `maxPixels` in `decode`: a forged `VP8L` header past the limit fails before the
 * image is allocated, the default admits 100 megapixels, and a caller's limit, `Infinity`
 * included, replaces it; `probe` reports any size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { probe } from "./codec.js";
import { decode } from "./decode.js";

/** A lossless file whose `VP8L` header declares `width` × `height`, without image data. */
function forged(width: number, height: number): Uint8Array {
	let bytes = new Uint8Array(26);
	let view = new DataView(bytes.buffer);
	bytes.set(
		[..."RIFF"].map((letter) => letter.charCodeAt(0)),
		0,
	);
	view.setUint32(4, 18, true);
	bytes.set(
		[..."WEBPVP8L"].map((letter) => letter.charCodeAt(0)),
		8,
	);
	view.setUint32(16, 5, true);
	bytes[20] = 0x2f;
	view.setUint32(21, ((width - 1) | ((height - 1) << 14)) >>> 0, true);
	return bytes;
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
		expect(unwrap(probe(forged(12_000, 12_000)))).toMatchObject({ width: 12_000 });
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
		let bytes = new Uint8Array(
			await readFile(new URL("fixtures/lossless-alpha.webp", import.meta.url)),
		);
		let size = unwrap(probe(bytes));
		let pixels = size.width * size.height;
		let refused = await decode(bytes, { maxPixels: pixels - 1 }).image();
		expect(isFailure(refused) && refused.error.message).toBe(
			`${size.width}×${size.height} exceeds maxPixels ${pixels - 1}`,
		);
		expect(isSuccess(await decode(bytes, { maxPixels: pixels }).image())).toBe(true);
	});
});
