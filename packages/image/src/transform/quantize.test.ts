/**
 * Tests for `quantize`: the color limit, determinism, what dithering buys on a gradient, alpha,
 * images already within the limit, streamed sources, carried metadata, invalid input and aborts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageBand } from "../image.js";

import { DecodedImage, decoded } from "../decoded-image.js";
import { ImageError } from "../image.js";

import { quantize } from "./offloaded.js";

/** A deterministic image of random RGB, opaque unless `alpha` sets each row's alpha. */
function noisy(width: number, height: number, alpha?: (y: number) => number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let state = 5;
	for (let index = 0; index < data.length; index++) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		data[index] = index % 4 === 3 ? (alpha?.(Math.floor(index / 4 / width)) ?? 255) : state >>> 24;
	}
	return { width, height, data };
}

/** Row alphas in tiers: `alphas[i]` above row `edges[i]`, the last alpha below every edge. */
function tiers(edges: number[], alphas: number[]): (y: number) => number {
	return (y) => {
		let tier = edges.findIndex((edge) => y < edge);
		return alphas[tier === -1 ? edges.length : tier] as number;
	};
}

/** A smooth left-to-right gradient between two opaque colors. */
function gradient(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let t = x / (width - 1);
			data.set([20 + 200 * t, 40 + 140 * t, 90 - 30 * t, 255], (y * width + x) * 4);
		}
	}
	return { width, height, data };
}

/** The pixels a result holds, failing the test on an error. */
function pixels(result: Result<Image, ImageError>): Image {
	return unwrap(result, (error) => {
		throw error;
	});
}

/** The distinct RGBA values of `image`. */
function colors(image: Image): Set<number> {
	let found = new Set<number>();
	let { data } = image;
	for (let at = 0; at < data.length; at += 4) {
		found.add(
			((data[at] as number) << 24) |
				((data[at + 1] as number) << 16) |
				((data[at + 2] as number) << 8) |
				(data[at + 3] as number),
		);
	}
	return found;
}

/**
 * The mean difference per channel between `image` and `reference` after both are averaged over
 * `size` × `size` blocks, which is what the eye sees of a dithered area from a distance.
 */
function blurredError(image: Image, reference: Image, size: number): number {
	let total = 0;
	let blocks = 0;
	for (let by = 0; by + size <= image.height; by += size) {
		for (let bx = 0; bx + size <= image.width; bx += size) {
			for (let channel = 0; channel < 3; channel++) {
				let difference = 0;
				for (let y = by; y < by + size; y++) {
					for (let x = bx; x < bx + size; x++) {
						let at = (y * image.width + x) * 4 + channel;
						difference += (image.data[at] as number) - (reference.data[at] as number);
					}
				}
				total += Math.abs(difference) / (size * size);
				blocks++;
			}
		}
	}
	return total / blocks;
}

/** A decode of `image` that publishes `rows` rows at a time, a timer turn apart. */
function streamed(image: Image, rows: number): DecodedImage {
	return new DecodedImage("test", undefined, undefined, async (job) => {
		let info = { format: "test", width: image.width, height: image.height, alpha: true };
		let resumed = await job.header(info, { ...image, data: image.data.slice() });
		if (isFailure(resumed)) return resumed;
		for (let y = rows; y < image.height + rows; y += rows) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			if (job.signal.aborted) return success(undefined);
			job.rows(y);
		}
		return success(undefined);
	});
}

/** Every band of `stream`, joined into one buffer. */
async function joined(stream: ReadableStream<ImageBand>): Promise<Uint8ClampedArray> {
	let parts: number[] = [];
	for await (let band of stream) parts.push(...band.data);
	return Uint8ClampedArray.from(parts);
}

describe("quantize", () => {
	test.each([1, 2, 7, 64, 256])("leaves at most %i colors", async (count) => {
		let source = noisy(64, 48, tiers([8, 16], [0, 100, 255]));
		for (let dither of [false, true]) {
			let image = pixels(await quantize(source, { colors: count, dither }).image());
			expect(image.width).toBe(64);
			expect(image.height).toBe(48);
			expect(colors(image).size).toBeLessThanOrEqual(count);
		}
	});

	test("returns the same pixels on every run", async () => {
		let source = noisy(80, 40);
		let first = pixels(await quantize(source, { colors: 16 }).image());
		let second = pixels(await quantize(source, { colors: 16 }).image());
		expect(second.data).toEqual(first.data);
	});

	test("dithering brings a gradient's average color closer to the source", async () => {
		let source = gradient(256, 32);
		let flat = pixels(await quantize(source, { colors: 6, dither: false }).image());
		let dithered = pixels(await quantize(source, { colors: 6 }).image());
		expect(blurredError(dithered, source, 4)).toBeLessThan(blurredError(flat, source, 4) / 2);
	});

	test("keeps transparent pixels transparent, opaque ones opaque and translucent ones close", async () => {
		let source = noisy(64, 30, tiers([10, 20], [0, 128, 255]));
		let image = pixels(await quantize(source, { colors: 32 }).image());
		for (let pixel = 0; pixel < 64 * 30; pixel++) {
			let alpha = image.data[pixel * 4 + 3] as number;
			let expected = source.data[pixel * 4 + 3] as number;
			if (expected === 128) expect(Math.abs(alpha - 128)).toBeLessThanOrEqual(24);
			else expect(alpha).toBe(expected);
		}
	});

	test("returns an image already within the limit unchanged", async () => {
		let source = noisy(40, 30);
		for (let pixel = 0; pixel < 40 * 30; pixel++)
			source.data.set([pixel % 5, 7, 9, 255], pixel * 4);
		let image = pixels(await quantize(source, { colors: 5 }).image());
		expect(image.data).toEqual(source.data);
	});

	test("reports the source's size and alpha in its header", async () => {
		let info = await quantize(noisy(12, 9)).info();
		expect(info).toEqual(success({ format: "quantize", width: 12, height: 9, alpha: false }));
	});

	test("keeps the source's orientation and metadata", async () => {
		let metadata = { exif: new Uint8Array([0x4d, 0x4d]), icc: new Uint8Array([1, 2, 3]) };
		let info = unwrap(
			await quantize(decoded(noisy(12, 9), { orientation: 8, metadata }), { colors: 4 }).info(),
		);
		expect(info).toMatchObject({ format: "quantize", orientation: 8, metadata });
	});

	test("a streamed source and its bands give the same pixels as the whole image", async () => {
		let source = noisy(50, 37, (y) => (y < 5 ? 0 : 255));
		let whole = pixels(await quantize(source, { colors: 40 }).image());
		let fromStream = quantize(streamed(source, 4), { colors: 40, budget: 0 });
		expect(pixels(await fromStream.image()).data).toEqual(whole.data);
		expect(await joined(fromStream.bands())).toEqual(whole.data);
	});

	test.each([
		[{ colors: 0 }, "options.colors"],
		[{ colors: 257 }, "options.colors"],
		[{ colors: 2.5 }, "options.colors"],
		[{ quality: 101 }, "options.quality"],
		[{ dither: "yes" as never }, "options.dither"],
	])("fails the readers on %o", async (options, message) => {
		let result = await quantize(noisy(4, 4), options).image();
		if (!isFailure(result)) throw new Error("Expected the quantize to fail");
		expect(result.error).toBeInstanceOf(ImageError);
		expect(result.error).toMatchObject({ format: "quantize", code: "unsupported" });
		expect(result.error.message).toContain(message);
	});

	test("fails the readers on an invalid image", async () => {
		let result = await quantize({ width: 3, height: 3, data: new Uint8ClampedArray(4) }).image();
		if (!isFailure(result)) throw new Error("Expected the quantize to fail");
		expect(result.error.code).toBe("corrupt");
	});

	test("an abort mid-run fails the readers", async () => {
		let controller = new AbortController();
		let quantizing = quantize(noisy(200, 200), { signal: controller.signal, budget: 0 });
		let result = quantizing.image();
		await new Promise((resolve) => setTimeout(resolve, 0));
		controller.abort();
		let settled = await result;
		if (!isFailure(settled)) throw new Error("Expected the quantize to fail");
		expect(settled.error.code).toBe("aborted");
	});

	test("an abort while the source streams disposes the source", async () => {
		let controller = new AbortController();
		let source = streamed(noisy(30, 40), 2);
		let result = quantize(source, { signal: controller.signal }).image();
		await new Promise((resolve) => setTimeout(resolve, 5));
		controller.abort();
		expect(isFailure(await result)).toBe(true);
		let decoded = await source.image();
		if (!isFailure(decoded)) throw new Error("Expected the source to be aborted");
		expect(decoded.error.code).toBe("aborted");
	});
});
