/**
 * Tests for `blur` and `sharpen`: both stay within a few levels of a float64 Gaussian over the
 * same edge-extended, premultiplied pixels, leave no dark or light fringe at transparent edges,
 * give a streamed source the same pixels, and fail on bad options.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { Image } from "../image.js";

import { blur, sharpen } from "./offloaded.js";
import {
	errorOf,
	fromBands,
	maxDifference,
	pixelAt,
	pixels,
	randomImage,
	smoothImage,
	streamed,
} from "./transform.cases.js";

/**
 * A float64 Gaussian blur of `image` in premultiplied alpha, out to four sigmas, with the
 * image continued by its edge pixels; returns premultiplied floats.
 */
function referenceBlur(image: Image, sigma: number): Float64Array {
	let { width, height, data } = image;
	let radius = Math.ceil(sigma * 4);
	let weights: number[] = [];
	for (let k = -radius; k <= radius; k++) weights.push(Math.exp(-(k * k) / (2 * sigma * sigma)));
	let total = weights.reduce((sum, weight) => sum + weight, 0);
	let kernel = weights.map((weight) => weight / total);
	let premultiplied = new Float64Array(data.length);
	for (let index = 0; index < data.length; index += 4) {
		let alpha = data[index + 3] as number;
		for (let channel = 0; channel < 3; channel++) {
			premultiplied[index + channel] = ((data[index + channel] as number) * alpha) / 255;
		}
		premultiplied[index + 3] = alpha;
	}
	let hold = (value: number, size: number) => Math.min(size - 1, Math.max(0, value));
	let across = new Float64Array(data.length);
	let result = new Float64Array(data.length);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			for (let channel = 0; channel < 4; channel++) {
				let sum = 0;
				for (let k = -radius; k <= radius; k++) {
					sum +=
						(kernel[k + radius] as number) *
						(premultiplied[(y * width + hold(x + k, width)) * 4 + channel] as number);
				}
				across[(y * width + x) * 4 + channel] = sum;
			}
		}
	}
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			for (let channel = 0; channel < 4; channel++) {
				let sum = 0;
				for (let k = -radius; k <= radius; k++) {
					sum +=
						(kernel[k + radius] as number) *
						(across[(hold(y + k, height) * width + x) * 4 + channel] as number);
				}
				result[(y * width + x) * 4 + channel] = sum;
			}
		}
	}
	return result;
}

/** Premultiplied floats back to straight bytes, rounded. */
function straight(premultiplied: Float64Array): Uint8ClampedArray {
	let output = new Uint8ClampedArray(premultiplied.length);
	for (let index = 0; index < premultiplied.length; index += 4) {
		let alpha = premultiplied[index + 3] as number;
		let scale = alpha > 0 ? 255 / alpha : 0;
		for (let channel = 0; channel < 3; channel++) {
			output[index + channel] = (premultiplied[index + channel] as number) * scale;
		}
		output[index + 3] = alpha;
	}
	return output;
}

/** Straight colors where alpha is high enough for them to be visible, transparent elsewhere. */
function visible(data: Uint8ClampedArray): Uint8ClampedArray {
	let output = data.slice();
	for (let index = 0; index < output.length; index += 4) {
		if ((output[index + 3] as number) < 16) output.fill(0, index, index + 3);
	}
	return output;
}

/** A red square on transparent black, so any black that bleeds in shows as a dark fringe. */
function redSquare(): Image {
	let width = 24;
	let data = new Uint8ClampedArray(width * width * 4);
	for (let y = 8; y < 16; y++) {
		for (let x = 8; x < 16; x++) data.set([255, 0, 0, 255], (y * width + x) * 4);
	}
	return { width, height: width, data };
}

describe("blur", () => {
	test.each([0.5, 1, 2, 2.5, 4, 10])(
		"stays within a few levels of a float Gaussian at sigma %d",
		async (sigma) => {
			for (let source of [randomImage(37, 23, 1, true), smoothImage(41, 29, 2)]) {
				let output = await pixels(blur(source, { sigma }));
				let expected = straight(referenceBlur(source, sigma));
				expect(maxDifference(output.data, expected)).toBeLessThanOrEqual(sigma > 2 ? 4 : 1);
			}
		},
	);

	test("matches the reference in translucent images", async () => {
		let source = randomImage(19, 17, 3);
		let output = await pixels(blur(source, { sigma: 1.5 }));
		let expected = straight(referenceBlur(source, 1.5));
		expect(maxDifference(visible(output.data), visible(expected))).toBeLessThanOrEqual(2);
	});

	test("keeps an edge against transparency its own color", async () => {
		for (let sigma of [1, 3, 8]) {
			let output = await pixels(blur(redSquare(), { sigma }));
			for (let index = 0; index < output.data.length; index += 4) {
				if ((output.data[index + 3] as number) < 4) continue;
				expect(Array.from(output.data.subarray(index, index + 3))).toEqual([255, 0, 0]);
			}
		}
	});

	test("gives a streamed source the same pixels, at sizes smaller than the filter", async () => {
		for (let [width, height, sigma] of [
			[31, 17, 1],
			[31, 17, 6],
			[3, 2, 9],
			[1, 1, 3],
			[1, 40, 1.5],
		] as const) {
			let source = randomImage(width, height, width + height);
			let expected = await pixels(blur(source, { sigma }));
			expect(await fromBands(blur(streamed(source, sigma), { sigma }))).toEqual(expected.data);
			expect(expected.data).toHaveLength(width * height * 4);
		}
	});

	test("leaves a flat image flat", async () => {
		let flat = { width: 9, height: 7, data: new Uint8ClampedArray(9 * 7 * 4).fill(77) };
		expect(await pixels(blur(flat, { sigma: 5 }))).toEqual(flat);
	});

	test.each([0, -1, Number.NaN, 2000])("fails on sigma %d", async (sigma) => {
		let error = await errorOf(blur(randomImage(3, 3, 0), { sigma }));
		expect(error?.code).toBe("unsupported");
		expect(error?.message).toContain("sigma");
	});
});

describe("sharpen", () => {
	/** The unsharp mask computed in floats from the reference blur. */
	function referenceSharpen(image: Image, sigma: number, amount: number): Uint8ClampedArray {
		let blurred = referenceBlur(image, sigma);
		let output = new Uint8ClampedArray(image.data.length);
		for (let index = 0; index < output.length; index += 4) {
			let alpha = blurred[index + 3] as number;
			for (let channel = 0; channel < 3; channel++) {
				let value = image.data[index + channel] as number;
				let soft = ((blurred[index + channel] as number) * 255) / alpha;
				output[index + channel] = value + amount * (value - soft);
			}
			output[index + 3] = image.data[index + 3] as number;
		}
		return output;
	}

	test("stays within a few levels of a float unsharp mask", async () => {
		for (let [sigma, amount] of [
			[1, 1],
			[0.6, 2],
			[3, 0.5],
		] as const) {
			for (let source of [randomImage(29, 21, 5, true), smoothImage(33, 27, 6)]) {
				let output = await pixels(sharpen(source, { sigma, amount }));
				let tolerance = Math.ceil((sigma > 2 ? 4 : 1) * amount) + 1;
				expect(
					maxDifference(output.data, referenceSharpen(source, sigma, amount)),
				).toBeLessThanOrEqual(tolerance);
			}
		}
	});

	test("gives no halo at an edge against transparency", async () => {
		let square = redSquare();
		for (let index = 0; index < square.data.length; index += 4) {
			if (square.data[index + 3] === 255) square.data.set([128, 128, 128, 255], index);
		}
		let output = await pixels(sharpen(square, { sigma: 2, amount: 3 }));
		expect(output).toEqual(square);
	});

	test("leaves differences up to the threshold alone", async () => {
		let source = randomImage(16, 16, 8, true);
		for (let index = 0; index < source.data.length; index += 4) {
			for (let channel = 0; channel < 3; channel++)
				source.data[index + channel] = 120 + ((source.data[index + channel] as number) % 6);
		}
		expect(await pixels(sharpen(source, { threshold: 10 }))).toEqual(source);
		expect(await pixels(sharpen(source, { threshold: 0 }))).not.toEqual(source);
	});

	test("keeps alpha and streams the same pixels", async () => {
		let source = randomImage(21, 18, 9);
		let output = await pixels(sharpen(source));
		for (let y = 0; y < source.height; y += 5)
			expect(pixelAt(output, 3, y)[3]).toBe(pixelAt(source, 3, y)[3]);
		expect(await fromBands(sharpen(streamed(source, 3)))).toEqual(output.data);
	});

	test("fails on a negative amount", async () => {
		expect((await errorOf(sharpen(randomImage(3, 3, 0), { amount: -1 })))?.message).toContain(
			"amount",
		);
	});
});
