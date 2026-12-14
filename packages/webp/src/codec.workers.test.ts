/**
 * Runs an encode and decode inside workerd, whose deployed clock stands still while code
 * runs, to show both finish in slices counted by pixels, run inline when asked for a thread,
 * and stop when the signal aborts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import { decode } from "./decode.js";
import { encode } from "./encode.js";

afterEach(() => {
	vi.restoreAllMocks();
});

/** A horizontal gradient, `width` × `height`, opaque. */
function gradient(
	width: number,
	height: number,
): { width: number; height: number; data: Uint8ClampedArray } {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let index = 0; index < width * height; index++) {
		let x = index % width;
		data.set([(x * 255) / width, 128, 255 - (x * 255) / width, 255], index * 4);
	}
	return { width, height, data };
}

describe("webp on workerd", () => {
	test("encodes and decodes in slices while the clock stands still", async () => {
		let frozen = performance.now();
		vi.spyOn(performance, "now").mockReturnValue(frozen);
		let image = gradient(256, 192);
		for (let lossless of [false, true]) {
			let bytes = unwrap(await encode(image, { lossless, budget: 1 }).bytes());
			let decoded = unwrap(await decode(bytes, { budget: 1 }).image());
			expect([decoded.width, decoded.height]).toEqual([256, 192]);
			expect(Math.abs((decoded.data[0] ?? 0) - (image.data[0] ?? 0))).toBeLessThan(8);
		}
	});

	test("runs inline when asked for a thread, as workerd has none", async () => {
		let image = gradient(640, 480);
		let inline = unwrap(await encode(image, { thread: false }).bytes());
		let asked = unwrap(await encode(image, { thread: true }).bytes());
		expect(asked).toEqual(inline);
		let decoded = unwrap(await decode(asked, { thread: true }).image());
		expect(decoded.data).toEqual(unwrap(await decode(inline, { thread: false }).image()).data);
	});

	test("stops encoding and decoding once the signal aborts", async () => {
		let bytes = unwrap(await encode(gradient(512, 512)).bytes());
		let decoding = new AbortController();
		let decoded = decode(bytes, { signal: decoding.signal, budget: 0 }).image();
		decoding.abort();
		let result = await decoded;
		expect(isFailure(result) && result.error.code).toBe("aborted");
		let encoding = new AbortController();
		let encoded = encode(gradient(512, 512), { signal: encoding.signal, budget: 0 }).bytes();
		encoding.abort();
		let written = await encoded;
		expect(isFailure(written) && written.error.code).toBe("aborted");
	});
});
