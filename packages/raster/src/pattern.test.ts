/**
 * Checks image patterns drawn smaller than their pixels against an area-averaged reference, so
 * a minified photo shows the average tone of what each canvas pixel covers instead of moiré,
 * and that the halvings a fill builds are kept per `Image` object.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Canvas } from "./canvas.js";
import { imagePattern } from "./paint.js";

/** The canvas's pixels, rendered wherever the default sends a canvas of its size. */
async function rendered(canvas: Canvas): Promise<Image> {
	return unwrap(await canvas.render());
}

/**
 * An opaque image of one-pixel stripes over a slow gradient, the worst case for aliasing: a
 * point sample lands on a black or a white stripe, while the true average is grey.
 */
function stripes(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			let stripe = (x + (y >> 3)) % 2 === 0 ? 255 : 0;
			data[index] = stripe;
			data[index + 1] = (y / height) * 255;
			data[index + 2] = ((x * 7 + y * 13) % 17) * 15;
			data[index + 3] = 255;
		}
	}
	return { width, height, data };
}

/**
 * The image scaled by `scale` the slow, exact way: each canvas pixel averages 16 × 16 point
 * samples spread over the image area it covers.
 */
function supersampled(image: Image, scale: number, width: number, height: number): Float64Array {
	let out = new Float64Array(width * height * 3);
	let samples = 16;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let sums = [0, 0, 0];
			for (let sy = 0; sy < samples; sy++) {
				for (let sx = 0; sx < samples; sx++) {
					let u = Math.min(image.width - 1, Math.floor((x + (sx + 0.5) / samples) / scale));
					let v = Math.min(image.height - 1, Math.floor((y + (sy + 0.5) / samples) / scale));
					let index = (v * image.width + u) * 4;
					for (let channel = 0; channel < 3; channel++) {
						sums[channel] = (sums[channel] ?? 0) + (image.data[index + channel] ?? 0);
					}
				}
			}
			for (let channel = 0; channel < 3; channel++) {
				out[(y * width + x) * 3 + channel] = (sums[channel] ?? 0) / (samples * samples);
			}
		}
	}
	return out;
}

/** The mean absolute difference, in 8-bit steps, between drawn pixels and the reference. */
function meanError(drawn: Uint8ClampedArray, reference: Float64Array): number {
	let total = 0;
	for (let pixel = 0; pixel < reference.length / 3; pixel++) {
		for (let channel = 0; channel < 3; channel++) {
			total += Math.abs((drawn[pixel * 4 + channel] ?? 0) - (reference[pixel * 3 + channel] ?? 0));
		}
	}
	return total / reference.length;
}

/** The image drawn by a bilinear point sample per pixel, with no prefilter. */
function pointSampled(
	image: Image,
	scale: number,
	width: number,
	height: number,
): Uint8ClampedArray {
	let out = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let u = Math.min(image.width - 1, Math.max(0, (x + 0.5) / scale - 0.5));
			let v = Math.min(image.height - 1, Math.max(0, (y + 0.5) / scale - 0.5));
			let left = Math.floor(u);
			let top = Math.floor(v);
			let right = Math.min(image.width - 1, left + 1);
			let bottom = Math.min(image.height - 1, top + 1);
			let fx = u - left;
			let fy = v - top;
			for (let channel = 0; channel < 3; channel++) {
				let at = (row: number, column: number) =>
					image.data[(row * image.width + column) * 4 + channel] ?? 0;
				out[(y * width + x) * 4 + channel] =
					(at(top, left) * (1 - fx) + at(top, right) * fx) * (1 - fy) +
					(at(bottom, left) * (1 - fx) + at(bottom, right) * fx) * fy;
			}
		}
	}
	return out;
}

describe("minified image patterns", () => {
	test.each([0.35, 0.26, 0.13, 0.6])(
		"at %f stays within 4 steps of the area average",
		async (scale) => {
			let image = stripes(256, 192);
			let width = Math.floor(256 * scale);
			let height = Math.floor(192 * scale);
			let canvas = new Canvas(width, height);
			canvas.fillRect(
				0,
				0,
				width,
				height,
				imagePattern({ image, transform: [scale, 0, 0, scale, 0, 0] }),
			);
			let reference = supersampled(image, scale, width, height);
			let drawn = meanError((await rendered(canvas)).data, reference);
			let aliased = meanError(pointSampled(image, scale, width, height), reference);
			expect(drawn).toBeLessThan(4);
			expect(aliased).toBeGreaterThan(drawn * 3);
		},
	);

	test("a rotated, minified image is filtered too", async () => {
		let image = stripes(128, 128);
		let canvas = new Canvas(64, 64);
		let angle = Math.PI / 2;
		let scale = 0.25;
		let cos = Math.cos(angle) * scale;
		let sin = Math.sin(angle) * scale;
		canvas.fillRect(0, 0, 64, 64, imagePattern({ image, transform: [cos, sin, -sin, cos, 32, 0] }));
		let { data } = await rendered(canvas);
		let reds = [];
		for (let y = 4; y < 28; y++) reds.push(data[(y * 64 + 16) * 4] ?? 0);
		expect(Math.max(...reds) - Math.min(...reds)).toBeLessThan(40);
	});

	test("an image shrunk past its last halving keeps its full colour", async () => {
		let data = new Uint8ClampedArray(5 * 3 * 4);
		for (let index = 0; index < data.length; index += 4) data.set([255, 0, 0, 255], index);
		let canvas = new Canvas(4, 4);
		canvas.fillRect(
			0,
			0,
			4,
			4,
			imagePattern({ image: { width: 5, height: 3, data }, transform: [0.01, 0, 0, 0.01, 0, 0] }),
		);
		expect(Array.from((await rendered(canvas)).data.slice(0, 4))).toEqual([255, 0, 0, 255]);
	});

	test("an image at its size or larger stays bilinear and exact", async () => {
		let image = stripes(8, 8);
		let canvas = new Canvas(8, 8);
		canvas.fillRect(0, 0, 8, 8, imagePattern({ image }));
		expect((await rendered(canvas)).data).toEqual(image.data);
	});
});

describe("nearest sampling", () => {
	/** Two rows of two hard-edged colors, one of them half transparent. */
	let art: Image = {
		width: 2,
		height: 2,
		data: Uint8ClampedArray.from([255, 0, 0, 255, 0, 0, 255, 128, 0, 0, 0, 0, 0, 255, 0, 255]),
	};

	test.each([false, true])(
		"enlarges each pixel into a whole square, thread: %s",
		async (thread) => {
			let canvas = new Canvas(8, 8);
			let transform: [number, number, number, number, number, number] = [4, 0, 0, 4, 0, 0];
			canvas.fillRect(0, 0, 8, 8, imagePattern({ image: art, transform, sampling: "nearest" }));
			let { data } = unwrap(await canvas.render({ thread }));
			for (let y = 0; y < 8; y++) {
				for (let x = 0; x < 8; x++) {
					let from = ((y >> 2) * 2 + (x >> 2)) * 4;
					let at = (y * 8 + x) * 4;
					expect([...data.subarray(at, at + 4)]).toEqual([...art.data.subarray(from, from + 4)]);
				}
			}
		},
	);

	test("takes whole pixels when it shrinks, where smooth averages", async () => {
		let image = stripes(64, 64);
		let transform: [number, number, number, number, number, number] = [0.25, 0, 0, 0.25, 0, 0];
		let reds = async (sampling: "smooth" | "nearest") => {
			let canvas = new Canvas(16, 16);
			canvas.fillRect(0, 0, 16, 16, imagePattern({ image, transform, sampling }));
			let { data } = await rendered(canvas);
			return new Set(data.filter((_, index) => index % 4 === 0));
		};
		expect([...(await reds("nearest"))].every((red) => red === 0 || red === 255)).toBe(true);
		expect([...(await reds("smooth"))].every((red) => red > 100 && red < 160)).toBe(true);
	});
});

describe("image reuse", () => {
	test("filling the same image again draws the same pixels", async () => {
		let image = stripes(200, 100);
		let pattern = imagePattern({ image, transform: [0.3, 0, 0, 0.3, 1, 2] });
		let first = new Canvas(64, 32);
		first.fillRect(0, 0, 64, 32, pattern);
		let second = new Canvas(64, 32);
		second.fillRect(0, 0, 64, 32, pattern);
		second.fillRect(0, 0, 64, 32, pattern);
		expect((await rendered(second)).data).toEqual((await rendered(first)).data);
	});

	test("a new Image object with changed pixels draws the change", async () => {
		let image = stripes(64, 64);
		let canvas = new Canvas(16, 16);
		canvas.fillRect(0, 0, 16, 16, imagePattern({ image, transform: [0.25, 0, 0, 0.25, 0, 0] }));
		let data = image.data.slice();
		for (let index = 0; index < data.length; index += 4) data[index] = 0;
		canvas.fillRect(
			0,
			0,
			16,
			16,
			imagePattern({ image: { ...image, data }, transform: [0.25, 0, 0, 0.25, 0, 0] }),
		);
		expect((await rendered(canvas)).data[0]).toBe(0);
	});

	test("a translucent image is never treated as opaque", async () => {
		let image = stripes(64, 64);
		image.data[3] = 0;
		let canvas = new Canvas(16, 16);
		canvas.fillRect(0, 0, 16, 16, { r: 0, g: 0, b: 1, a: 1 });
		canvas.fillRect(0, 0, 16, 16, imagePattern({ image, transform: [0.25, 0, 0, 0.25, 0, 0] }));
		expect((await rendered(canvas)).data[2]).toBeGreaterThan(0);
	});
});
