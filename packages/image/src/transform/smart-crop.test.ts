/**
 * Tests for `smartCrop` and `smartCropRegion`: on seeded synthetic images with an obvious
 * subject (a detailed patch on a flat background) the window always holds the subject, a flat
 * image is cut at its center, both functions agree, and bad options fail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image } from "../image.js";

import type { Region } from "./geometry.js";

import { crop } from "./geometry.js";
import { smartCrop, smartCropRegion } from "./smart-crop.js";
import { errorOf, pixels, seeded, streamed } from "./transform.cases.js";

/** A flat gray `width` × `height` image with a `size`-pixel square of colored noise at `left`, `top`. */
function subject(width: number, height: number, patch: Region, seed: number): Image {
	let next = seeded(seed);
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			let inside =
				x >= patch.left &&
				x < patch.left + patch.width &&
				y >= patch.top &&
				y < patch.top + patch.height;
			if (inside) data.set([next() * 255, next() * 255, next() * 255, 255], index);
			else data.set([180, 182, 178, 255], index);
		}
	}
	return { width, height, data };
}

/** Whether `inner` lies entirely inside `outer`. */
function contains(outer: Region, inner: Region): boolean {
	return (
		inner.left >= outer.left &&
		inner.top >= outer.top &&
		inner.left + inner.width <= outer.left + outer.width &&
		inner.top + inner.height <= outer.top + outer.height
	);
}

/** The region, or the failure thrown. */
async function regionOf(...args: Parameters<typeof smartCropRegion>): Promise<Region> {
	let result = await smartCropRegion(...args);
	if (isFailure(result)) throw result.error;
	return result.data;
}

describe("smartCropRegion", () => {
	test("keeps a detailed subject inside the window wherever it sits", async () => {
		let next = seeded(42);
		for (let round = 0; round < 12; round++) {
			let width = 300 + Math.floor(next() * 500);
			let height = 200 + Math.floor(next() * 300);
			let size = 30 + Math.floor(next() * 40);
			let patch = {
				left: Math.floor(next() * (width - size)),
				top: Math.floor(next() * (height - size)),
				width: size,
				height: size,
			};
			let image = subject(width, height, patch, round);
			let square = await regionOf(image, { aspect: 1 });
			expect(square.width).toBe(Math.min(width, height));
			expect(contains(square, patch)).toBe(true);
			let fixed = await regionOf(image, { width: size * 2, height: size * 2 });
			expect(contains(fixed, patch)).toBe(true);
			let wide = await regionOf(image, { aspect: 3 });
			expect(contains(wide, { ...patch, top: wide.top, height: wide.height })).toBe(true);
		}
	});

	test("cuts a flat image at its center", async () => {
		let flat = { width: 400, height: 200, data: new Uint8ClampedArray(400 * 200 * 4).fill(90) };
		expect(await regionOf(flat, { aspect: 1 })).toEqual({
			left: 100,
			top: 0,
			width: 200,
			height: 200,
		});
	});

	test("finds the same region in a streamed source", async () => {
		let image = subject(320, 180, { left: 250, top: 40, width: 40, height: 40 }, 3);
		expect(await regionOf(streamed(image, 1), { aspect: 1 })).toEqual(
			await regionOf(image, { aspect: 1 }),
		);
	});

	test("returns the whole image when the window is the whole image", async () => {
		let image = subject(90, 60, { left: 0, top: 0, width: 5, height: 5 }, 1);
		expect(await regionOf(image, { aspect: 1.5 })).toEqual({
			left: 0,
			top: 0,
			width: 90,
			height: 60,
		});
	});

	test("fails when aborted", async () => {
		let result = await smartCropRegion(
			subject(50, 50, { left: 0, top: 0, width: 5, height: 5 }, 1),
			{
				aspect: 1,
				signal: AbortSignal.abort(),
			},
		);
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});
});

describe("smartCrop", () => {
	test("crops the region smartCropRegion picks, at full resolution", async () => {
		let image = subject(500, 300, { left: 380, top: 120, width: 50, height: 50 }, 9);
		let region = await regionOf(image, { aspect: 4 / 3 });
		let output = await pixels(smartCrop(image, { aspect: 4 / 3 }));
		expect(output).toEqual(await pixels(crop(image, region)));
		expect(output.width).toBe(400);
	});

	test("reports the window's size before reading a row", async () => {
		let info = await smartCrop(
			streamed(subject(120, 80, { left: 0, top: 0, width: 4, height: 4 }, 2), 2),
			{
				width: 30,
				height: 20,
			},
		).info();
		expect(info).toMatchObject({ data: { width: 30, height: 20 } });
	});

	test.each([
		[{ aspect: 1, width: 10 }, "either"],
		[{ aspect: 0 }, "aspect"],
		[{ width: 200, height: 10 }, "width"],
		[{ width: 10 }, "height"],
	])("fails on %o", async (options, name) => {
		let error = await errorOf(
			smartCrop(subject(100, 100, { left: 0, top: 0, width: 4, height: 4 }, 1), options),
		);
		expect(error?.code).toBe("unsupported");
		expect(error?.message).toContain(name);
	});
});
