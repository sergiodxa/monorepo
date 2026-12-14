/**
 * Tests for the `maxPixels` limit: `checkMaxPixels` itself, the resolved limit every decode's
 * job carries, `Images.decode` passing it to the codec, and the transforms and `resize`
 * failing an output larger than the limit before allocating it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, isSuccess, success } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageCodec, ImageInfo } from "./image.js";

import { DecodedImage } from "./decoded-image.js";
import { ImageError } from "./image.js";
import { Images } from "./images.js";
import { checkMaxPixels, DEFAULT_MAX_PIXELS } from "./max-pixels.js";
import { resize } from "./resize/index.js";
import { extend } from "./transform/index.js";

/** A `width` × `height` opaque image. */
function blank(width: number, height: number): Image {
	return { width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) };
}

/** The limit a decode's job receives for `options`. */
async function jobLimit(options?: ImageCodec.RunOptions): Promise<number> {
	let seen = Number.NaN;
	let decoding = new DecodedImage("toy", Uint8Array.of(1), options, async (job) => {
		seen = job.maxPixels;
		return await job.header({ format: "toy", width: 1, height: 1, alpha: false }, blank(1, 1));
	});
	await decoding.image();
	return seen;
}

/** The failure's code and message, or `undefined` for a success. */
function failureOf(result: Result<unknown, ImageError>): [string, string] | undefined {
	return isFailure(result) ? [result.error.code, result.error.message] : undefined;
}

describe("checkMaxPixels", () => {
	test("lets an image up to the limit through", () => {
		expect(isSuccess(checkMaxPixels("toy", 10_000, 10_000))).toBe(true);
		expect(isSuccess(checkMaxPixels("toy", 10, 10, 100))).toBe(true);
		expect(isSuccess(checkMaxPixels("toy", 2 ** 20, 2 ** 20, Infinity))).toBe(true);
	});

	test("fails a larger image as unsupported, naming both sizes", () => {
		expect(failureOf(checkMaxPixels("png", 40_000, 40_000))).toEqual([
			"unsupported",
			"40000×40000 exceeds maxPixels 100000000",
		]);
		expect(failureOf(checkMaxPixels("png", 11, 10, 100))?.[0]).toBe("unsupported");
	});

	test("fails a limit that is not a positive number", () => {
		for (let limit of [0, -1, Number.NaN]) {
			let result = checkMaxPixels("png", 1, 1, limit);
			expect(isFailure(result) && result.error).toBeInstanceOf(ImageError);
			expect(failureOf(result)?.[1]).toContain("maxPixels must be a positive number");
		}
	});
});

describe("DecodedImage", () => {
	test("hands the decoder the caller's limit, 100 megapixels by default", async () => {
		expect(DEFAULT_MAX_PIXELS).toBe(100_000_000);
		expect(await jobLimit()).toBe(100_000_000);
		expect(await jobLimit({ maxPixels: 5000 })).toBe(5000);
		expect(await jobLimit({ maxPixels: Infinity })).toBe(Infinity);
	});

	test("Images.decode passes the limit to the codec", async () => {
		let limits: number[] = [];
		let codec: ImageCodec = {
			format: "toy",
			mimeType: "image/toy",
			extensions: ["toy"],
			sniff: (bytes) => bytes[0] === 0x7a,
			probe: (): Result<ImageInfo, ImageError> =>
				success({ format: "toy", width: 1, height: 1, alpha: false }),
			decode(input, options) {
				return new DecodedImage("toy", input, options, async (job) => {
					limits.push(job.maxPixels);
					let header = { format: "toy", width: 1, height: 1, alpha: false };
					return await job.header(header, blank(1, 1));
				});
			},
		};
		let images = new Images([codec]);
		await images.decode(Uint8Array.of(0x7a), { maxPixels: 64 }).image();
		await images.decode(Uint8Array.of(0x7a)).image();
		expect(limits).toEqual([64, 100_000_000]);
	});
});

describe("transform outputs", () => {
	test("extend fails an output past the limit before allocating it", async () => {
		let result = await extend(blank(10, 10), { right: 1, maxPixels: 100 }).info();
		expect(failureOf(result)).toEqual(["unsupported", "11×10 exceeds maxPixels 100"]);
		let wide = await extend(blank(1, 1), { right: 40_000, bottom: 40_000 }).info();
		expect(failureOf(wide)).toEqual(["unsupported", "40001×40001 exceeds maxPixels 100000000"]);
		expect(isSuccess(await extend(blank(10, 10), { maxPixels: 100 }).image())).toBe(true);
	});

	test("resize fails an upscale past the limit before allocating it", async () => {
		let result = await resize(blank(10, 10), {
			width: 11,
			height: 10,
			fit: "fill",
			maxPixels: 100,
		}).info();
		expect(failureOf(result)).toEqual(["unsupported", "11×10 exceeds maxPixels 100"]);
		let huge = await resize(blank(2, 2), { width: 15_000, height: 10_000, fit: "fill" }).info();
		expect(failureOf(huge)?.[1]).toBe("15000×10000 exceeds maxPixels 100000000");
		let lifted = resize(blank(2, 2), { width: 10, height: 10, fit: "fill", maxPixels: Infinity });
		expect(isSuccess(await lifted.image())).toBe(true);
	});
});
