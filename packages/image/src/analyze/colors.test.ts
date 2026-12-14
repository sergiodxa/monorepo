/**
 * The color analyses: exact averages and histograms, `isOpaque`'s early answers, and palettes
 * that find the colors a synthetic image is made of, with the right shares, every time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decoded } from "../decoded-image.js";

import { noise, scene, split, streamed } from "./images.cases.js";
import { dominantColor, palette } from "./palette.js";
import { averageColor, histogram, isOpaque } from "./stats.js";

const RED = [220, 30, 40, 255];
const BLUE = [20, 60, 200, 255];

describe("averageColor", () => {
	test("weights color by alpha and averages alpha", async () => {
		let image = noise(33, 17, 1, true);
		let sums = [0, 0, 0, 0];
		for (let at = 0; at < image.data.length; at += 4) {
			let a = image.data[at + 3] as number;
			for (let channel = 0; channel < 3; channel++) {
				sums[channel] = (sums[channel] as number) + (image.data[at + channel] as number) * a;
			}
			sums[3] = (sums[3] as number) + a;
		}
		let alpha = sums[3] as number;
		expect(unwrap(await averageColor(image))).toEqual({
			r: Math.round((sums[0] as number) / alpha),
			g: Math.round((sums[1] as number) / alpha),
			b: Math.round((sums[2] as number) / alpha),
			a: Math.round(alpha / (33 * 17)),
		});
	});

	test("ignores transparent pixels and is zero when nothing is visible", async () => {
		let half = split(10, 4, 0.5, [255, 0, 0, 0], [0, 0, 255, 255]);
		expect(unwrap(await averageColor(half))).toEqual({ r: 0, g: 0, b: 255, a: 128 });
		let clear = split(4, 4, 1, [9, 9, 9, 0], [9, 9, 9, 0]);
		expect(unwrap(await averageColor(clear))).toEqual({ r: 0, g: 0, b: 0, a: 0 });
	});
});

describe("histogram", () => {
	test("counts every pixel in each channel and in luma", async () => {
		let image = split(10, 3, 0.3, RED, [255, 255, 255, 0]);
		let bins = unwrap(await histogram(image));
		expect(bins.red[220]).toBe(9);
		expect(bins.red[255]).toBe(21);
		expect(bins.alpha[0]).toBe(21);
		expect(bins.alpha[255]).toBe(9);
		expect(bins.luma[255]).toBe(21);
		let redLuma = Math.round(0.2126 * 220 + 0.7152 * 30 + 0.0722 * 40);
		expect(bins.luma[redLuma]).toBe(9);
		for (let channel of [bins.red, bins.green, bins.blue, bins.alpha, bins.luma]) {
			expect(channel.reduce((total, count) => total + count, 0)).toBe(30);
		}
	});
});

describe("isOpaque", () => {
	test("is true only when every alpha is 255", async () => {
		expect(unwrap(await isOpaque(scene(40, 30, 1)))).toBe(true);
		let image = scene(40, 30, 1);
		image.data[image.data.length - 1] = 254;
		expect(unwrap(await isOpaque(image))).toBe(false);
		expect(unwrap(await isOpaque(streamed(image, 4)))).toBe(false);
	});

	test("answers a header without alpha without decoding a pixel", async () => {
		let rows = 0;
		let source = streamed(scene(40, 30, 1, true), 4, false);
		source.addEventListener("progress", (event) => {
			rows = event.rows;
		});
		expect(unwrap(await isOpaque(source))).toBe(true);
		expect(rows).toBe(0);
	});

	test("stops reading at the first see-through pixel", async () => {
		let image = scene(40, 200, 1);
		image.data[3] = 0;
		let source = streamed(image, 4);
		expect(unwrap(await isOpaque(source))).toBe(false);
	});
});

describe("palette", () => {
	test("finds the two colors of a two-color image with their shares", async () => {
		let image = split(200, 100, 0.7, RED, BLUE);
		let colors = unwrap(await palette(image));
		expect(colors).toHaveLength(2);
		expect(colors[0]).toMatchObject({ r: 220, g: 30, b: 40 });
		expect(colors[1]).toMatchObject({ r: 20, g: 60, b: 200 });
		expect(colors[0]?.share).toBeCloseTo(0.7, 2);
		expect(colors[1]?.share).toBeCloseTo(0.3, 2);
	});

	test("samples a large image and still gets the shares right", async () => {
		let image = split(2000, 1500, 0.25, RED, BLUE);
		let colors = unwrap(await palette(image, { colors: 3 }));
		expect(colors.map(({ r, g, b }) => [r, g, b])).toEqual([
			[20, 60, 200],
			[220, 30, 40],
		]);
		expect(colors[0]?.share).toBeCloseTo(0.75, 2);
	});

	test("ignores transparent pixels", async () => {
		let image = split(50, 50, 0.6, [0, 255, 0, 0], BLUE);
		let colors = unwrap(await palette(image));
		expect(colors).toEqual([{ r: 20, g: 60, b: 200, share: 1 }]);
		let clear = split(8, 8, 1, [0, 255, 0, 0], [0, 255, 0, 0]);
		expect(unwrap(await palette(clear))).toEqual([]);
		expect(unwrap(await dominantColor(clear))).toBeUndefined();
	});

	test("is deterministic and sorted by share", async () => {
		let image = scene(300, 200, 3);
		let first = unwrap(await palette(image, { colors: 8 }));
		let second = unwrap(await palette(streamed(image, 9), { colors: 8 }));
		expect(second).toEqual(first);
		expect(first).toHaveLength(8);
		let shares = first.map((color) => color.share);
		expect(shares).toEqual([...shares].sort((a, b) => b - a));
		expect(shares.reduce((total, share) => total + share, 0)).toBeCloseTo(1, 10);
	});

	test("gives a small distinct accent its own color", async () => {
		let image = split(100, 100, 0.95, [200, 200, 200, 255], [255, 0, 128, 255]);
		let colors = unwrap(await palette(image, { colors: 2 }));
		expect(colors[1]).toMatchObject({ r: 255, g: 0, b: 128 });
	});

	test("dominantColor is the largest cluster", async () => {
		let image = split(100, 10, 0.2, RED, BLUE);
		expect(unwrap(await dominantColor(image))).toMatchObject({ r: 20, g: 60, b: 200 });
	});

	test("rejects a color count outside 1 to 256", async () => {
		for (let colors of [0, 257, 2.5]) {
			let result = await palette(scene(4, 4, 1), { colors });
			expect(isFailure(result) && result.error.code).toBe("unsupported");
		}
	});

	test("reads a decode the same as its pixels", async () => {
		let image = scene(64, 48, 4, true);
		expect(unwrap(await palette(decoded(image)))).toEqual(unwrap(await palette(image)));
	});
});
