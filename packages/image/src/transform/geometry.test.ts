/**
 * Tests for the geometry transforms: each output matches a straightforward reference loop
 * pixel for pixel on seeded random images of odd sizes, streamed sources give the same pixels
 * as images in memory, and invalid options fail the readers with `"unsupported"`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageError } from "../image.js";

import { DecodedImage } from "../decoded-image.js";

import { crop, extend, flip, flop, rotate, trim } from "./geometry.js";
import { errorOf, fromBands, pixels, randomImage, seeded, streamed } from "./transform.cases.js";

/** An image of `width` × `height` whose pixel at `x`, `y` is `pick(x, y)`. */
function build(width: number, height: number, pick: (x: number, y: number) => number[]): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) data.set(pick(x, y), (y * width + x) * 4);
	}
	return { width, height, data };
}

/** The pixel at `x`, `y` of `image`. */
function at(image: Image, x: number, y: number): number[] {
	let index = (y * image.width + x) * 4;
	return Array.from(image.data.subarray(index, index + 4));
}

/** Sizes with odd and single-pixel sides. */
const SIZES: Array<[number, number]> = [
	[1, 1],
	[1, 7],
	[9, 1],
	[13, 7],
	[31, 17],
];

describe("crop", () => {
	test("copies the rectangle pixel for pixel", async () => {
		for (let [seed, [width, height]] of SIZES.entries()) {
			let source = randomImage(width, height, seed);
			let next = seeded(seed);
			let left = Math.floor(next() * width);
			let top = Math.floor(next() * height);
			let region = {
				left,
				top,
				width: 1 + Math.floor(next() * (width - left)),
				height: 1 + Math.floor(next() * (height - top)),
			};
			let output = await pixels(crop(source, region));
			let expected = build(region.width, region.height, (x, y) => at(source, left + x, top + y));
			expect(output).toEqual(expected);
		}
	});

	test("gives the same pixels from a streamed source, read whole or in bands", async () => {
		let source = randomImage(23, 19, 4);
		let region = { left: 3, top: 5, width: 11, height: 9 };
		let expected = await pixels(crop(source, region));
		expect(await pixels(crop(streamed(source, 1), region))).toEqual(expected);
		expect(await fromBands(crop(streamed(source, 2), region))).toEqual(expected.data);
	});

	test("finishes without waiting for rows below the rectangle", async () => {
		let source = randomImage(8, 8, 1);
		let stalled = new DecodedImage("stall", undefined, undefined, async (job) => {
			let resumed = await job.header({ format: "stall", width: 8, height: 8, alpha: true }, source);
			if (isFailure(resumed)) return resumed;
			job.rows(3);
			return await new Promise<Result<void, ImageError>>(() => undefined);
		});
		let output = await pixels(crop(stalled, { left: 1, top: 1, width: 7, height: 2 }));
		expect(output).toEqual(build(7, 2, (x, y) => at(source, x + 1, y + 1)));
	});

	test.each([
		[{ left: -1, top: 0, width: 1, height: 1 }, "left"],
		[{ left: 0, top: 0, width: 0, height: 1 }, "width"],
		[{ left: 2, top: 0, width: 3, height: 1 }, "width"],
		[{ left: 0, top: 4, width: 1, height: 1 }, "top"],
		[{ left: 0, top: 0, width: 1, height: 1.5 }, "height"],
	])("fails %o naming %s", async (region, name) => {
		let error = await errorOf(crop(randomImage(4, 4, 0), region));
		expect(error?.code).toBe("unsupported");
		expect(error?.message).toContain(name);
	});
});

describe("extend", () => {
	test("surrounds the source with the background", async () => {
		for (let [seed, [width, height]] of SIZES.entries()) {
			let source = randomImage(width, height, seed);
			let margins = { top: seed, right: 2, bottom: 1, left: 3 };
			let output = await pixels(extend(source, { ...margins, background: "#10203040" }));
			let expected = build(width + 5, height + seed + 1, (x, y) => {
				let inside = x >= 3 && x < 3 + width && y >= seed && y < seed + height;
				return inside ? at(source, x - 3, y - seed) : [16, 32, 48, 64];
			});
			expect(output).toEqual(expected);
		}
	});

	test("defaults to transparent black and streams the same pixels", async () => {
		let source = randomImage(7, 5, 9);
		let output = await pixels(extend(source, { bottom: 2, left: 1 }));
		expect(at(output, 0, 0)).toEqual([0, 0, 0, 0]);
		expect(at(output, 1, 0)).toEqual(at(source, 0, 0));
		expect(await fromBands(extend(streamed(source, 4), { bottom: 2, left: 1 }))).toEqual(
			output.data,
		);
	});

	test("fails on a negative margin or a bad color", async () => {
		expect((await errorOf(extend(randomImage(2, 2, 0), { top: -1 })))?.code).toBe("unsupported");
		let bad = await errorOf(extend(randomImage(2, 2, 0), { top: 1, background: "red" }));
		expect(bad?.message).toContain("background");
	});
});

describe("rotate, flip and flop", () => {
	test("match reference loops for every turn", async () => {
		for (let [seed, [width, height]] of SIZES.entries()) {
			let source = randomImage(width, height, seed);
			let clockwise = build(height, width, (x, y) => at(source, y, height - 1 - x));
			let half = build(width, height, (x, y) => at(source, width - 1 - x, height - 1 - y));
			let counter = build(height, width, (x, y) => at(source, width - 1 - y, x));
			let upsideDown = build(width, height, (x, y) => at(source, x, height - 1 - y));
			let mirrored = build(width, height, (x, y) => at(source, width - 1 - x, y));
			expect(await pixels(rotate(source, 90))).toEqual(clockwise);
			expect(await pixels(rotate(source, 180))).toEqual(half);
			expect(await pixels(rotate(source, 270))).toEqual(counter);
			expect(await pixels(rotate(source, -90))).toEqual(counter);
			expect(await pixels(rotate(source, 360))).toEqual(source);
			expect(await pixels(flip(source))).toEqual(upsideDown);
			expect(await pixels(flop(source))).toEqual(mirrored);
		}
	});

	test("give the same pixels from a streamed source", async () => {
		let source = randomImage(29, 13, 7);
		for (let turn of [90, 180, 270]) {
			let expected = await pixels(rotate(source, turn));
			expect(await fromBands(rotate(streamed(source, turn), turn))).toEqual(expected.data);
		}
		expect(await pixels(flip(streamed(source, 1)))).toEqual(await pixels(flip(source)));
		expect(await fromBands(flop(streamed(source, 2)))).toEqual((await pixels(flop(source))).data);
	});

	test("reads pixels at an unaligned offset", async () => {
		let source = randomImage(5, 3, 2);
		let buffer = new Uint8ClampedArray(source.data.length + 1);
		buffer.set(source.data, 1);
		let unaligned = { ...source, data: buffer.subarray(1) };
		expect(await pixels(flop(unaligned))).toEqual(await pixels(flop(source)));
		expect(await pixels(rotate(unaligned, 90))).toEqual(await pixels(rotate(source, 90)));
	});

	test("report the turned size before reading a row", async () => {
		let info = await rotate(streamed(randomImage(6, 4, 1), 1), 90).info();
		expect(info).toMatchObject({ data: { width: 4, height: 6 } });
	});

	test("fail on an angle that is not a quarter turn", async () => {
		let error = await errorOf(rotate(randomImage(2, 2, 0), 45));
		expect(error?.code).toBe("unsupported");
		expect(error?.message).toContain("90");
	});
});

describe("trim", () => {
	test("crops the border matching the top-left pixel", async () => {
		let source = build(9, 7, (x, y) =>
			x >= 2 && x < 6 && y >= 1 && y < 4 ? [x * 20, y * 30, 9, 255] : [5, 5, 5, 255],
		);
		let output = await pixels(trim(source));
		expect(output.width).toBe(4);
		expect(output.height).toBe(3);
		expect(at(output, 0, 0)).toEqual([40, 30, 9, 255]);
	});

	test("matches a reference scan on random content within a border", async () => {
		let next = seeded(11);
		for (let round = 0; round < 20; round++) {
			let width = 3 + Math.floor(next() * 20);
			let height = 3 + Math.floor(next() * 20);
			let box = {
				left: Math.floor(next() * width),
				top: Math.floor(next() * height),
				right: 0,
				bottom: 0,
			};
			box.right = box.left + Math.floor(next() * (width - box.left));
			box.bottom = box.top + Math.floor(next() * (height - box.top));
			let noise = randomImage(width, height, round, true);
			let source = build(width, height, (x, y) => {
				let inside = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
				if (!inside) return [0, 0, 0, 0];
				return (x + y) % 2 === 0 ? [255, 0, 0, 255] : at(noise, x, y).map((v) => v & 0xf0);
			});
			let output = await pixels(trim(source, { threshold: 0 }));
			let expected = referenceTrim(source, 0);
			expect(output).toEqual(expected);
		}
	});

	test("compares against a given color within the threshold", async () => {
		let source = build(6, 6, (x, y) =>
			x === 3 && y === 2 ? [200, 0, 0, 255] : [250 - x, 250, 250, 255],
		);
		let output = await pixels(trim(source, { background: "#fafafa", threshold: 8 }));
		expect([output.width, output.height]).toEqual([1, 1]);
		let loose = await pixels(trim(source, { background: "#fafafa", threshold: 2 }));
		expect([loose.width, loose.height]).toEqual([3, 6]);
	});

	test("returns an image that is all border whole", async () => {
		let source = build(4, 3, () => [1, 2, 3, 255]);
		expect(await pixels(trim(source))).toEqual(source);
	});

	test("fails on a threshold out of range", async () => {
		expect((await errorOf(trim(randomImage(2, 2, 0), { threshold: 300 })))?.code).toBe(
			"unsupported",
		);
	});
});

/** The smallest rectangle of pixels differing from the top-left one by more than `threshold`. */
function referenceTrim(image: Image, threshold: number): Image {
	let reference = at(image, 0, 0);
	let bounds = { left: Infinity, top: Infinity, right: -1, bottom: -1 };
	for (let y = 0; y < image.height; y++) {
		for (let x = 0; x < image.width; x++) {
			let pixel = at(image, x, y);
			let same =
				(pixel[3] === 0 && reference[3] === 0) ||
				pixel.every(
					(value, channel) => Math.abs(value - (reference[channel] as number)) <= threshold,
				);
			if (same) continue;
			bounds = {
				left: Math.min(bounds.left, x),
				top: Math.min(bounds.top, y),
				right: Math.max(bounds.right, x),
				bottom: Math.max(bounds.bottom, y),
			};
		}
	}
	if (bounds.right < 0) return image;
	return build(bounds.right - bounds.left + 1, bounds.bottom - bounds.top + 1, (x, y) =>
		at(image, bounds.left + x, bounds.top + y),
	);
}
