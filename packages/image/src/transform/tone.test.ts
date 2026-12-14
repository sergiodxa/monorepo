/**
 * Tests for the tone transforms: each matches its formula per pixel on seeded random images
 * (exactly where the table is the formula, within a level where a table quantizes), keeps
 * alpha, streams the same pixels, and fails on bad options.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { DecodedImage } from "../decoded-image.js";
import type { Image } from "../image.js";

import type { Source } from "./run.js";

import {
	contrast,
	duotone,
	flatten,
	gamma,
	grayscale,
	invert,
	modulate,
	normalize,
	tint,
} from "./tone.js";
import {
	errorOf,
	fromBands,
	maxDifference,
	pixelAt,
	pixels,
	randomImage,
	streamed,
} from "./transform.cases.js";

/** `image` with every pixel replaced by `map(r, g, b, a)`. */
function mapped(
	image: Image,
	map: (r: number, g: number, b: number, a: number) => number[],
): Uint8ClampedArray {
	let output = new Uint8ClampedArray(image.data.length);
	for (let index = 0; index < output.length; index += 4) {
		let [r = 0, g = 0, b = 0, a = 0] = image.data.subarray(index, index + 4);
		output.set(
			map(r, g, b, a).map((value) => Math.min(255, Math.max(0, Math.round(value)))),
			index,
		);
	}
	return output;
}

/** sRGB decoded to linear light. */
function linear(value: number): number {
	let unit = value / 255;
	return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
}

/** Linear light encoded to an sRGB byte. */
function encoded(value: number): number {
	let unit = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
	return unit * 255;
}

/** Rec. 709 luminance in linear light, encoded as an sRGB byte. */
function luminance(r: number, g: number, b: number): number {
	return encoded(0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b));
}

/** A 2 × 2 image from four pixels. */
function quad(...pixelList: number[][]): Image {
	return { width: 2, height: 2, data: new Uint8ClampedArray(pixelList.flat()) };
}

describe("per-pixel formulas", () => {
	let source = randomImage(37, 29, 21);

	test("grayscale takes the linear-light Rec. 709 luminance", async () => {
		let expected = mapped(source, (r, g, b, a) => {
			let gray = luminance(r, g, b);
			return [gray, gray, gray, a];
		});
		expect(maxDifference((await pixels(grayscale(source))).data, expected)).toBeLessThanOrEqual(1);
	});

	test("contrast, gamma and invert match their formulas exactly", async () => {
		let stretch = (v: number) => (v - 127.5) * 1.7 + 127.5;
		expect((await pixels(contrast(source, 1.7))).data).toEqual(
			mapped(source, (r, g, b, a) => [stretch(r), stretch(g), stretch(b), a]),
		);
		let lift = (v: number) => 255 * (v / 255) ** (1 / 2.2);
		expect((await pixels(gamma(source, 2.2))).data).toEqual(
			mapped(source, (r, g, b, a) => [lift(r), lift(g), lift(b), a]),
		);
		expect((await pixels(invert(source))).data).toEqual(
			mapped(source, (r, g, b, a) => [255 - r, 255 - g, 255 - b, a]),
		);
	});

	test("modulate is the identity by default and grayscale at saturation 0", async () => {
		expect(maxDifference((await pixels(modulate(source))).data, source.data)).toBeLessThanOrEqual(
			1,
		);
		expect(
			maxDifference((await pixels(modulate(source, { hue: 360 }))).data, source.data),
		).toBeLessThanOrEqual(1);
		let gray = mapped(source, (r, g, b, a) => {
			let luma = 0.213 * r + 0.715 * g + 0.072 * b;
			return [luma, luma, luma, a];
		});
		expect(
			maxDifference((await pixels(modulate(source, { saturation: 0 }))).data, gray),
		).toBeLessThanOrEqual(1);
		let doubled = mapped(source, (r, g, b, a) => [2 * r, 2 * g, 2 * b, a]);
		expect(
			maxDifference((await pixels(modulate(source, { brightness: 2 }))).data, doubled),
		).toBeLessThanOrEqual(1);
	});

	test("modulate turns hues as CSS's hue-rotate()", async () => {
		let red = quad([255, 0, 0, 255], [255, 0, 0, 255], [255, 0, 0, 255], [255, 0, 0, 7]);
		let turned = await pixels(modulate(red, { hue: 120 }));
		expect(pixelAt(turned, 0, 0)).toEqual([0, 113, 0, 255]);
		expect(pixelAt(turned, 1, 1)[3]).toBe(7);
	});

	test("tint keeps black and white and puts the color in the middle", async () => {
		let ramp = quad([0, 0, 0, 255], [255, 255, 255, 255], [188, 188, 188, 255], [55, 55, 55, 9]);
		let output = await pixels(tint(ramp, { r: 200, g: 100, b: 50 }));
		expect(pixelAt(output, 0, 0)).toEqual([0, 0, 0, 255]);
		expect(pixelAt(output, 1, 0)).toEqual([255, 255, 255, 255]);
		let mid = luminance(188, 188, 188) / 255;
		let expected = [200, 100, 50].map((channel) => channel + (255 - channel) * (mid * 2 - 1));
		expect(maxDifference(pixelAt(output, 0, 1).slice(0, 3), expected)).toBeLessThanOrEqual(1);
		expect(pixelAt(output, 1, 1)[3]).toBe(9);
	});

	test("duotone maps luminance from dark to light", async () => {
		let output = await pixels(duotone(source, "#102030", "#f0e0d0"));
		let expected = mapped(source, (r, g, b, a) => {
			let t = Math.round(luminance(r, g, b)) / 255;
			return [16 + 224 * t, 32 + 192 * t, 48 + 160 * t, a];
		});
		expect(maxDifference(output.data, expected)).toBeLessThanOrEqual(1);
	});

	test("flatten composites over an opaque color exactly", async () => {
		let output = await pixels(flatten(source, "#336699"));
		let expected = mapped(source, (r, g, b, a) => [
			(r * a + 0x33 * (255 - a)) / 255,
			(g * a + 0x66 * (255 - a)) / 255,
			(b * a + 0x99 * (255 - a)) / 255,
			255,
		]);
		expect(maxDifference(output.data, expected)).toBeLessThanOrEqual(1);
		expect(await flatten(source, "#336699").info()).toMatchObject({ data: { alpha: false } });
	});

	test("flatten composites over a translucent color with source-over", async () => {
		let output = await pixels(flatten(source, { r: 10, g: 200, b: 90, a: 100 }));
		let expected = mapped(source, (r, g, b, a) => {
			let under = (100 * (255 - a)) / 255;
			let total = a + under;
			return [
				(r * a + 10 * under) / total,
				(g * a + 200 * under) / total,
				(b * a + 90 * under) / total,
				total,
			];
		});
		expect(maxDifference(output.data, expected)).toBeLessThanOrEqual(1);
	});
});

describe("normalize", () => {
	test("stretches the luma range to black and white", async () => {
		let width = 101;
		let data = new Uint8ClampedArray(width * 4);
		for (let x = 0; x < width; x++) data.set([50 + x, 50 + x, 50 + x, 255], x * 4);
		let ramp = { width, height: 1, data };
		let output = await pixels(normalize(ramp, { lower: 0, upper: 100 }));
		expect(pixelAt(output, 0, 0)).toEqual([0, 0, 0, 255]);
		expect(pixelAt(output, 100, 0)).toEqual([255, 255, 255, 255]);
		expect(pixelAt(output, 50, 0)).toEqual([128, 128, 128, 255]);
	});

	test("leaves out transparent pixels and leaves a flat image alone", async () => {
		let grays = quad([100, 100, 100, 255], [200, 200, 200, 255], [0, 0, 0, 0], [255, 255, 255, 0]);
		let output = await pixels(normalize(grays, { lower: 0, upper: 100 }));
		expect(pixelAt(output, 0, 0)).toEqual([0, 0, 0, 255]);
		expect(pixelAt(output, 1, 0)).toEqual([255, 255, 255, 255]);
		let flat = quad([9, 9, 9, 255], [9, 9, 9, 255], [9, 9, 9, 255], [9, 9, 9, 255]);
		expect(await pixels(normalize(flat))).toEqual(flat);
	});

	test("fails when upper is not above lower", async () => {
		expect(
			(await errorOf(normalize(randomImage(2, 2, 0), { lower: 60, upper: 40 })))?.message,
		).toContain("upper");
	});
});

describe("streaming and options", () => {
	let operations: Array<[string, (source: Source) => DecodedImage]> = [
		["grayscale", (source) => grayscale(source)],
		["modulate", (source) => modulate(source, { saturation: 1.4, hue: 33, brightness: 0.9 })],
		["contrast", (source) => contrast(source, 0.6)],
		["gamma", (source) => gamma(source, 0.7)],
		["invert", (source) => invert(source)],
		["tint", (source) => tint(source, "#a0784f")],
		["duotone", (source) => duotone(source, "#000", "#fff")],
		["normalize", (source) => normalize(source)],
		["flatten", (source) => flatten(source, "#fff")],
	];

	test.each(operations)("%s gives a streamed source the same pixels", async (_name, operation) => {
		let source = randomImage(23, 31, 4);
		let expected = await pixels(operation(source));
		expect(await fromBands(operation(streamed(source, 6)))).toEqual(expected.data);
	});

	test.each<[string, DecodedImage]>([
		["contrast", contrast(randomImage(2, 2, 0), -1)],
		["gamma", gamma(randomImage(2, 2, 0), 0)],
		["modulate", modulate(randomImage(2, 2, 0), { saturation: Number.NaN })],
		["tint", tint(randomImage(2, 2, 0), "#12")],
		["duotone", duotone(randomImage(2, 2, 0), "#000", { r: 0, g: 0, b: 300 })],
		["flatten", flatten(randomImage(2, 2, 0), "white")],
	])("%s fails on a bad option", async (name, decoded) => {
		let error = await errorOf(decoded);
		expect(error?.code).toBe("unsupported");
		expect(error?.message).toContain(name);
	});
});
