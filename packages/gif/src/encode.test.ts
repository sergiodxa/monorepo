/**
 * Tests of `encode` and `encodeAnimation`: what fits is read back exactly, what does not keeps
 * to the colors asked for, and only what moved is stored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image, ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { decoded } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decodeAnimation } from "./decode-animation.js";
import { decode } from "./decode.js";
import { encodeAnimation } from "./encode-animation.js";
import { encode } from "./encode.js";
import { colorsIn, draw, fileOf, gradient, noise } from "./images.testing.js";

/** A square of 4 by 4 at `x` on a transparent or colored ground. */
function square(x: number, ground: ReadonlyArray<number>): Image {
	return draw(40, 10, (column, row) =>
		column >= x && column < x + 4 && row >= 3 && row < 7 ? [200, 30, 40, 255] : ground,
	);
}

/** Images as frames of the same time. */
function framesOf(images: ReadonlyArray<Image>, duration = 100) {
	return images.map((image) => ({ image, duration }));
}

/** The code and message a result failed with. */
function errorOf(result: Result<unknown, ImageError>): string {
	return isFailure(result) ? `${result.error.code}: ${result.error.message}` : "no error";
}

/** The mean difference between two images once each block of 8 by 8 is averaged. */
function blurredError(one: Image, other: Image): number {
	let total = 0;
	let blocks = 0;
	for (let y = 0; y + 8 <= one.height; y += 8)
		for (let x = 0; x + 8 <= one.width; x += 8)
			for (let channel = 0; channel < 3; channel++) {
				let sum = 0;
				for (let at = 0; at < 64; at++) {
					let byte = ((y + (at >> 3)) * one.width + x + (at & 7)) * 4 + channel;
					sum += one.data[byte]! - other.data[byte]!;
				}
				total += Math.abs(sum) / 64;
				blocks++;
			}
	return total / blocks;
}

describe("encode", () => {
	test.each([1, 2, 3, 4, 5, 16, 17, 128, 129, 255, 256])(
		"reads back an image of %i colors exactly",
		async (count) => {
			let image = noise(150, 90, count);
			expect(unwrap(await decode(await fileOf(encode(image))).image())).toEqual(image);
		},
	);

	test.each([2, 256])("counts transparency among %i colors", async (count) => {
		let image = noise(80, 60, count, true);
		expect(unwrap(await decode(await fileOf(encode(image))).image())).toEqual(image);
	});

	test("starts its table over in an image long enough to fill it", async () => {
		let image = noise(700, 500, 256);
		expect(unwrap(await decode(await fileOf(encode(image))).image())).toEqual(image);
	});

	test("compresses a flat image to almost nothing", async () => {
		let file = await fileOf(encode(draw(500, 500, () => [1, 2, 3, 255])));
		expect(file.length).toBeLessThan(1_100);
	});

	test.each([2, 16, 256])("reduces a gradient to %i colors", async (colors) => {
		let image = unwrap(await decode(await fileOf(encode(gradient(120, 80), { colors }))).image());
		expect(colorsIn(image)).toBeLessThanOrEqual(colors);
		expect(colorsIn(image)).toBeGreaterThan(colors / 2);
	});

	test("makes a pixel transparent under half opacity, and opaque from there", async () => {
		let image = draw(4, 1, (x) => [90, 80, 70, [0, 127, 128, 255][x]!]);
		let { data } = unwrap(await decode(await fileOf(encode(image))).image());
		expect([3, 7, 11, 15].map((at) => data[at])).toEqual([0, 0, 255, 255]);
		expect([...data.subarray(8, 11)]).toEqual([90, 80, 70]);
	});

	test("takes an image that is still decoding", async () => {
		let image = noise(20, 20, 9);
		expect(unwrap(await decode(await fileOf(encode(decoded(image)))).image())).toEqual(image);
	});

	test("fails its readers for a wrong option, a side too long or an abort", async () => {
		let image = noise(2, 2, 2);
		let wrong = { dither: "yes" } as never;
		expect(errorOf(await encode(image, { colors: 1 }).bytes())).toContain("options.colors");
		expect(errorOf(await encode(image, wrong).bytes())).toContain("options.dither");
		expect(errorOf(await encode(noise(65_536, 1, 2)).bytes())).toContain("unsupported");
		let { signal } = new AbortController();
		expect(errorOf(await encode(image, { signal }).bytes())).toBe("no error");
		expect(errorOf(await encode(image, { signal: AbortSignal.abort() }).bytes())).toContain(
			"aborted",
		);
	});
});

describe("encodeAnimation", () => {
	test.each([
		["a colored ground", [20, 90, 200, 255]],
		["a transparent ground", [0, 0, 0, 0]],
	])("reads back what moves over %s", async (_, ground) => {
		let images = [0, 5, 7, 30, 30, 12].map((x) => square(x, ground));
		let frames = images.map((image, index) => ({ image, duration: 50 + index * 20 }));
		let animation = unwrap(await decodeAnimation(await fileOf(encodeAnimation({ frames }))));
		expect(animation.plays).toBe(Infinity);
		expect(animation.frames.map(({ image }) => image)).toEqual(
			images.filter((_image, index) => index !== 4),
		);
		expect(animation.frames.map(({ duration }) => duration)).toEqual([50, 70, 90, 240, 150]);
	});

	test("reads back frames that share nothing, with and without room for transparency", async () => {
		for (let count of [8, 255, 256]) {
			let images = [noise(61, 40, count), noise(61, 40, count), noise(61, 40, count, true)];
			images[1]!.data.reverse();
			images[1] = draw(61, 40, (x, y) => [
				...images[0]!.data.subarray(((39 - y) * 61 + x) * 4, ((39 - y) * 61 + x) * 4 + 4),
			]);
			if (count === 256) images.pop();
			let file = await fileOf(encodeAnimation({ frames: framesOf(images) }));
			let { frames } = unwrap(await decodeAnimation(file));
			expect(frames.map(({ image }) => image)).toEqual(images);
		}
	});

	test("stores only what changed", async () => {
		let still = noise(200, 100, 100);
		let moved = { ...still, data: still.data.slice() };
		moved.data.set([1, 254, 7, 255], (50 * 200 + 70) * 4);
		let one = await fileOf(encodeAnimation({ frames: framesOf([still]) }));
		let two = await fileOf(encodeAnimation({ frames: framesOf([still, moved]) }));
		expect(two.length - one.length).toBeLessThan(60);
	});

	test("keeps the whole time when frames do not last whole hundredths", async () => {
		let images = Array.from({ length: 30 }, (_, x) => square(x, [0, 0, 0, 255]));
		let file = await fileOf(encodeAnimation({ frames: framesOf(images, 1000 / 30) }));
		let durations = unwrap(await decodeAnimation(file)).frames.map(({ duration }) => duration);
		expect(durations.reduce((sum, duration) => sum + duration, 0)).toBe(1000);
		expect(new Set(durations)).toEqual(new Set([30, 40]));
	});

	test.each([1, 2, 65_536, Infinity])("plays %d times", async (plays) => {
		let frames = framesOf([square(0, [0, 0, 0, 255]), square(9, [0, 0, 0, 255])]);
		let file = await fileOf(encodeAnimation({ frames, plays }));
		expect(unwrap(await decodeAnimation(file)).plays).toBe(plays);
	});

	test("shares one palette, so what stays still is the same in every frame", async () => {
		let images = [0, 40, 80].map((moved) => {
			let image = gradient(96, 64, moved);
			image.data.set(gradient(96, 64).data.subarray(0, 96 * 32 * 4));
			return image;
		});
		let file = await fileOf(encodeAnimation({ frames: framesOf(images) }, { colors: 32 }));
		let { frames } = unwrap(await decodeAnimation(file));
		let [first, ...others] = frames.map(({ image }) => image.data.subarray(0, 96 * 32 * 4));
		for (let other of others) expect(other).toEqual(first);
		expect(colorsIn(frames[2]!.image)).toBeLessThanOrEqual(32);
	});

	test("dithers a gradient closer to its colors, and leaves flat areas alone", async () => {
		let image = gradient(480, 320);
		image.data.fill(255, 0, 480 * 16 * 4);
		let results = await Promise.all(
			[true, false].map(async (dither) => {
				let options = { colors: 64, dither };
				let file = await fileOf(encodeAnimation({ frames: framesOf([image]) }, options));
				return unwrap(await decode(file).image());
			}),
		);
		let [dithered, flat] = results as [Image, Image];
		expect(blurredError(dithered, image)).toBeLessThan(blurredError(flat, image) * 0.65);
		expect(new Set(new Uint32Array(dithered.data.slice(0, 480 * 16 * 4).buffer)).size).toBe(1);
	});

	test("fails its readers for frames or options that cannot be written", async () => {
		let image = square(0, [0, 0, 0, 255]);
		let failing = async (animation: Parameters<typeof encodeAnimation>[0]) =>
			errorOf(await encodeAnimation(animation).bytes());
		expect(await failing({ frames: [] })).toContain("needs a frame");
		expect(await failing({ frames: framesOf([image, noise(3, 3, 2)]) })).toContain(
			"Frame 1 is 3×3",
		);
		expect(await failing({ frames: framesOf([image], 0) })).toContain("Frame 0 needs a duration");
		expect(await failing({ frames: framesOf([image], NaN) })).toContain("Frame 0 needs");
		expect(await failing({ frames: framesOf([image]), plays: 0 })).toContain("plays");
		let short = { ...image, data: image.data.slice(4) };
		expect(await failing({ frames: framesOf([image, short]) })).toContain("Frame 1 has the wrong");
	});
});
