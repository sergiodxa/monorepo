/**
 * Tests for `collect`: bands assemble into one image in order, a band out of place or of the
 * wrong size is `"corrupt"`, a short stream is `"truncated"`, and a stream's error is the
 * failure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ImageBand, ImageInfo, ImageStream } from "./image.js";

import { collect } from "./collect.js";
import { ImageError } from "./image.js";

const INFO: ImageInfo = { format: "fake", width: 2, height: 3, alpha: true };

/** A band of `height` rows at `y`, every byte set to `value`. */
function band(y: number, height: number, value: number, width = INFO.width): ImageBand {
	return { y, width, height, data: new Uint8ClampedArray(width * height * 4).fill(value) };
}

/** A stream of `bands`, erroring with `error` after them when one is given. */
function streamOf(bands: ImageBand[], error?: unknown): ImageStream {
	return {
		info: INFO,
		bands: new ReadableStream({
			start(controller) {
				for (let each of bands) controller.enqueue(each);
				if (error) controller.error(error);
				else controller.close();
			},
		}),
	};
}

/** The failure's code, or `"success"`. */
async function codeOf(stream: ImageStream): Promise<string> {
	let result = await collect(stream);
	return isFailure(result) ? result.error.code : "success";
}

describe("collect", () => {
	test("places each band's rows where its y says", async () => {
		let image = unwrap(await collect(streamOf([band(0, 1, 10), band(1, 2, 20)])));
		expect(image.width).toBe(2);
		expect(image.height).toBe(3);
		expect(Array.from(image.data.slice(0, 8))).toEqual(Array(8).fill(10));
		expect(Array.from(image.data.slice(8))).toEqual(Array(16).fill(20));
	});

	test("accepts the whole image as one band", async () => {
		let image = unwrap(await collect(streamOf([band(0, 3, 7)])));
		expect(image.data.every((value) => value === 7)).toBe(true);
	});

	test("rejects a band that skips, repeats or overruns rows", async () => {
		expect(await codeOf(streamOf([band(1, 1, 0)]))).toBe("corrupt");
		expect(await codeOf(streamOf([band(0, 1, 0), band(0, 1, 0)]))).toBe("corrupt");
		expect(await codeOf(streamOf([band(0, 4, 0)]))).toBe("corrupt");
		expect(await codeOf(streamOf([band(0, 0, 0)]))).toBe("corrupt");
	});

	test("rejects a band of the wrong width or byte length", async () => {
		expect(await codeOf(streamOf([band(0, 1, 0, 3)]))).toBe("corrupt");
		let short = { ...band(0, 1, 0), data: new Uint8ClampedArray(4) };
		expect(await codeOf(streamOf([short]))).toBe("corrupt");
	});

	test("fails with truncated when the bands end before the last row", async () => {
		let result = await collect(streamOf([band(0, 2, 0)]));
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error.code).toBe("truncated");
		expect(result.error.format).toBe("fake");
	});

	test("returns the ImageError a stream errors with", async () => {
		let error = new ImageError("fake", "corrupt", "Bad Huffman code");
		let result = await collect(streamOf([band(0, 1, 0)], error));
		expect(isFailure(result) && result.error).toBe(error);
	});

	test("wraps any other stream error as corrupt with it as cause", async () => {
		let error = new TypeError("boom");
		let result = await collect(streamOf([], error));
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error.code).toBe("corrupt");
		expect(result.error.cause).toBe(error);
	});
});
