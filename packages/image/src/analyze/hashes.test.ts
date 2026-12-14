/**
 * BlurHash and ThumbHash match their reference npm encoders byte for byte, read whole or band
 * by band, and pHash keeps resized and recompressed copies close and different pictures far.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { encode as referenceBlurhash } from "blurhash";
import * as jpegJS from "jpeg-js";
import { rgbaToThumbHash } from "thumbhash";
import { describe, expect, test } from "vitest";

import type { Image } from "../image.js";

import { blurhash } from "./blurhash.js";
import { BoxGrid } from "./grid.js";
import { noise, scene, streamed } from "./images.cases.js";
import { hashDistance, perceptualHash } from "./perceptual-hash.js";
import { thumbhash, thumbnailSize } from "./thumbhash.js";

/** `image` box-averaged to `width` × `height`, the way the hashes downscale. */
function boxed(image: Image, width: number, height: number): Image {
	let grid = new BoxGrid(image.width, image.height, width, height);
	grid.add({ y: 0, width: image.width, height: image.height, data: image.data });
	return { width, height, data: grid.rgba() };
}

/** `image` through jpeg-js at `quality`, as a lossy copy of the same picture. */
function recompressed(image: Image, quality: number): Image {
	let file = jpegJS.encode({ width: image.width, height: image.height, data: image.data }, quality);
	let decoded = jpegJS.decode(file.data, { useTArray: true });
	return {
		width: decoded.width,
		height: decoded.height,
		data: new Uint8ClampedArray(decoded.data),
	};
}

describe("blurhash", () => {
	let images = [
		["noise 37×23", noise(37, 23, 1)],
		["scene 160×120", scene(160, 120, 2)],
		["scene with alpha 90×140", scene(90, 140, 3, true)],
		["one pixel", noise(1, 1, 4)],
	] as const;
	let components = [
		[4, 3],
		[1, 1],
		[9, 9],
		[3, 7],
	] as const;

	for (let [name, image] of images) {
		for (let [x, y] of components) {
			test(`matches the reference encoder on ${name} with ${x}×${y} components`, async () => {
				let expected = referenceBlurhash(image.data, image.width, image.height, x, y);
				expect(unwrap(await blurhash(image, { x, y }))).toBe(expected);
			});
		}
	}

	test("hashes a decode the same as the pixels", async () => {
		let image = scene(120, 80, 5);
		let whole = unwrap(await blurhash(image));
		expect(unwrap(await blurhash(streamed(image)))).toBe(whole);
		expect(whole).toBe(referenceBlurhash(image.data, 120, 80, 4, 3));
	});

	test("rejects components outside 1 to 9", async () => {
		let result = await blurhash(noise(4, 4, 1), { x: 10 });
		expect(isFailure(result) && result.error.code).toBe("unsupported");
	});
});

describe("thumbhash", () => {
	let images = [
		["noise 100×100", noise(100, 100, 1)],
		["noise with alpha 64×31", noise(64, 31, 2, true)],
		["scene landscape 100×40", scene(100, 40, 3)],
		["scene portrait with alpha 30×100", scene(30, 100, 4, true)],
		["one pixel", noise(1, 1, 5)],
	] as const;

	for (let [name, image] of images) {
		test(`matches the reference encoder on ${name}`, async () => {
			let expected = rgbaToThumbHash(image.width, image.height, image.data);
			expect(unwrap(await thumbhash(image))).toEqual(expected);
			expect(unwrap(await thumbhash(streamed(image, 3)))).toEqual(expected);
		});
	}

	test("box-downscales a larger image to fit 100 × 100 first", async () => {
		let image = scene(640, 427, 6, true);
		let size = thumbnailSize(640, 427);
		expect(size).toEqual({ width: 100, height: 67 });
		let small = boxed(image, size.width, size.height);
		let expected = rgbaToThumbHash(small.width, small.height, small.data);
		expect(unwrap(await thumbhash(image))).toEqual(expected);
		expect(unwrap(await thumbhash(streamed(image, 11)))).toEqual(expected);
	});

	test("keeps a sliver at least one pixel on its short side", () => {
		expect(thumbnailSize(4000, 10)).toEqual({ width: 100, height: 1 });
	});
});

describe("perceptualHash", () => {
	let original = scene(480, 360, 7);

	test("is 16 hexadecimal digits and the same for a decode", async () => {
		let hash = unwrap(await perceptualHash(original));
		expect(hash).toMatch(/^[0-9a-f]{16}$/);
		expect(unwrap(await perceptualHash(streamed(original, 13)))).toBe(hash);
	});

	test("keeps resized and recompressed copies within a few bits", async () => {
		let hash = unwrap(await perceptualHash(original));
		let half = unwrap(await perceptualHash(boxed(original, 240, 180)));
		let lossy = unwrap(await perceptualHash(recompressed(original, 40)));
		expect(hashDistance(hash, half)).toBeLessThanOrEqual(4);
		expect(hashDistance(hash, lossy)).toBeLessThanOrEqual(6);
	});

	test("puts different pictures far apart", async () => {
		let hash = unwrap(await perceptualHash(original));
		for (let seed of [8, 9, 10]) {
			let other = unwrap(await perceptualHash(scene(480, 360, seed)));
			expect(hashDistance(hash, other)).toBeGreaterThanOrEqual(16);
		}
	});

	test("counts transparent areas as white", async () => {
		let white = { width: 8, height: 8, data: new Uint8ClampedArray(256).fill(255) };
		let clear = { width: 8, height: 8, data: new Uint8ClampedArray(256) };
		expect(unwrap(await perceptualHash(clear))).toBe(unwrap(await perceptualHash(white)));
	});

	test("hashDistance counts differing bits, four per missing or invalid digit", () => {
		expect(hashDistance("0000000000000000", "0000000000000000")).toBe(0);
		expect(hashDistance("f000000000000001", "0000000000000000")).toBe(5);
		expect(hashDistance("ffff", "ff")).toBe(8);
		expect(hashDistance("zz", "00")).toBe(8);
	});

	test("hashes an image smaller than its grid", async () => {
		expect(isSuccess(await perceptualHash(noise(5, 3, 1)))).toBe(true);
	});
});
