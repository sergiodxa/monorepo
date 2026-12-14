/**
 * Tests for `orient`: all eight Exif orientations against flips and quarter turns composed by
 * hand, the rewritten header and Exif, upright pixels streaming through, the orientation a
 * rotation keeps, and failures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageInfo } from "../image.js";

import { DecodedImage, decoded } from "../decoded-image.js";
import { readExifOrientation } from "../exif.js";
import { ImageError } from "../image.js";

import { rotate } from "./geometry.js";
import { orient } from "./orient.js";
import { held } from "./transform.cases.js";

/** A `width` × `height` image whose every pixel is distinct: its index in the red and green bytes. */
function numbered(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let index = 0; index < width * height; index++) {
		data.set([index & 0xff, index >> 8, 7, 255], index * 4);
	}
	return { width, height, data };
}

/** Each pixel's index, read back from {@link numbered}'s encoding, row by row. */
function indices(image: Image): number[][] {
	let rows: number[][] = [];
	for (let y = 0; y < image.height; y++) {
		let row: number[] = [];
		for (let x = 0; x < image.width; x++) {
			let at = (y * image.width + x) * 4;
			row.push((image.data[at] ?? 0) + (image.data[at + 1] ?? 0) * 256);
		}
		rows.push(row);
	}
	return rows;
}

/** A grid mirrored left to right. */
function mirror(grid: number[][]): number[][] {
	return grid.map((row) => [...row].reverse());
}

/** A grid turned a quarter turn clockwise. */
function clockwise(grid: number[][]): number[][] {
	let width = grid[0]?.length ?? 0;
	return Array.from({ length: width }, (_, x) => grid.map((row) => row[x] ?? -1).reverse());
}

/**
 * What a viewer displays for each orientation, by the Exif definitions: 2 mirrors, 3 turns
 * half way, 4 mirrors and turns half way, 6 turns clockwise, 8 counter-clockwise, 5 mirrors
 * and turns counter-clockwise, and 7 mirrors and turns clockwise.
 */
function displayed(grid: number[][], orientation: number): number[][] {
	let turns = [0, 0, 0, 2, 2, 3, 1, 1, 3][orientation] ?? 0;
	let mirrored = [2, 4, 5, 7].includes(orientation);
	let result = mirrored ? mirror(grid) : grid;
	for (let turn = 0; turn < turns; turn++) result = clockwise(result);
	return result;
}

/** A minimal big-endian TIFF block holding `orientation` as its only tag. */
function exif(orientation: number): Uint8Array {
	return new Uint8Array([
		0x4d,
		0x4d,
		0,
		42,
		0,
		0,
		0,
		8,
		0,
		1,
		0x01,
		0x12,
		0,
		3,
		0,
		0,
		0,
		1,
		0,
		orientation,
		0,
		0,
		0,
		0,
		0,
		0,
	]);
}

describe("orient", () => {
	test.each([1, 2, 3, 4, 5, 6, 7, 8] as const)(
		"applies orientation %i as a viewer displays it",
		async (orientation) => {
			let source = numbered(5, 3);
			let result = unwrap(await orient(decoded(source, { orientation })).image());
			expect(indices(result)).toEqual(displayed(indices(source), orientation));
		},
	);

	test("reports an upright header with its Exif rewritten, before reading pixels", async () => {
		let source = numbered(4, 2);
		let icc = new Uint8Array([1, 2, 3]);
		let upright = orient(
			decoded(source, { format: "jpeg", orientation: 6, metadata: { exif: exif(6), icc } }),
		);
		let info = unwrap(await upright.info());
		expect(info).toMatchObject({ format: "orient", width: 2, height: 4, orientation: 1 });
		expect(info.metadata?.icc).toBe(icc);
		expect(info.metadata?.exif && readExifOrientation(info.metadata.exif)).toBe(1);
	});

	test("drops an Exif block it cannot rewrite", async () => {
		let metadata: ImageInfo.Metadata = { exif: new Uint8Array([1, 2]), xmp: new Uint8Array([3]) };
		let info = unwrap(await orient(decoded(numbered(2, 2), { orientation: 3, metadata })).info());
		expect(info.metadata).toEqual({ xmp: metadata.xmp });
	});

	test("hands upright pixels and their header through", async () => {
		let source = numbered(3, 3);
		let decoding = decoded(source, { format: "png" });
		let result = orient(decoding);
		expect(unwrap(await result.image())).toBe(source);
		expect(unwrap(await result.info())).toEqual(unwrap(await decoding.info()));
	});

	test("streams an upright source's rows before its input ends", async () => {
		let source = numbered(3, 4);
		let input = held(source, 2, { orientation: 1 });
		let upright = orient(input.decode);
		expect(unwrap(await upright.info())).toMatchObject({ format: "held", width: 3, height: 4 });
		let first = await upright.bands().getReader().read();
		expect(first.value).toMatchObject({ y: 0, height: 2 });
		input.release();
		expect(indices(unwrap(await upright.image()))).toEqual(indices(source));
	});

	test("applies the orientation a rotation keeps on top of the turn", async () => {
		let source = numbered(5, 3);
		let turned = rotate(decoded(source, { orientation: 6 }), 90);
		expect(unwrap(await turned.info()).orientation).toBe(6);
		let shown = unwrap(await orient(turned).image());
		expect(indices(shown)).toEqual(clockwise(displayed(indices(source), 6)));
	});

	test("reads the orientation an Image in memory carries", async () => {
		let source = { ...numbered(3, 2), orientation: 8 };
		let result = unwrap(await orient(source).image());
		expect(indices(result)).toEqual(displayed(indices(source), 8));
		let invalid = { ...numbered(3, 2), orientation: 12 };
		expect(unwrap(await orient(invalid).image())).toBe(invalid);
	});

	test("passes the source's failure through and refuses a broken Image", async () => {
		let error = new ImageError("jpeg", "truncated", "cut");
		let failing = new DecodedImage("jpeg", undefined, undefined, async () => ({
			status: "failure",
			error,
		}));
		let result = await orient(failing).image();
		expect(isFailure(result) && result.error).toBe(error);
		let broken = await orient({ width: 2, height: 2, data: new Uint8ClampedArray(3) }).image();
		expect(isFailure(broken) && broken.error.code).toBe("corrupt");
	});

	test("fails as aborted when its signal aborts", async () => {
		let controller = new AbortController();
		controller.abort();
		let result = await orient(decoded(numbered(2, 2), { orientation: 6 }), {
			signal: controller.signal,
		}).image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});
});
