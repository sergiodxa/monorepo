/**
 * Tests for `encode`: round trips through `decode` above a PSNR floor, the frame and scan
 * headers each option writes, optimized tables per scan, alpha compositing, and the images and
 * options it refuses through its readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { decoded, EncodedImage, ImageError } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { scaleTable } from "./encoder.js";
import { probe } from "./probe.js";
import { LUMINANCE_QUANTIZATION } from "./tables.js";

/** A smooth gradient with a sharp colored square, `width` × `height`. */
function picture(width: number, height: number, alpha = 255): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let at = (y * width + x) * 4;
			let square = x > width / 3 && x < width / 2 && y > height / 3 && y < height / 2;
			data.set(
				square ? [200, 30, 40, alpha] : [(x * 255) / width, (y * 255) / height, 128, alpha],
				at,
			);
		}
	}
	return { width, height, data };
}

/**
 * Asserts that `encode` returned readers that both fail with an `ImageError` of `code` whose
 * message contains `text`.
 */
async function expectFailure(encoded: EncodedImage, code: string, text: string): Promise<void> {
	expect(encoded).toBeInstanceOf(EncodedImage);
	let result = await encoded.bytes();
	if (!isFailure(result)) throw new Error("Expected the encode to fail");
	expect(result.error).toBeInstanceOf(ImageError);
	expect(result.error).toMatchObject({ format: "jpeg", code });
	expect(result.error.message).toContain(text);
	await expect(drain(encoded.stream())).rejects.toBe(result.error);
}

/** Every chunk of `stream`, read to the end. */
async function drain(stream: ReadableStream<Uint8Array>): Promise<Uint8Array[]> {
	let chunks: Uint8Array[] = [];
	for await (let chunk of stream) chunks.push(chunk);
	return chunks;
}

/** Peak signal-to-noise ratio of `b` against `a` over the color channels, in decibels. */
function psnr(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
	let error = 0;
	for (let index = 0; index < a.length; index++) {
		if (index % 4 !== 3) error += ((a[index] ?? 0) - (b[index] ?? 0)) ** 2;
	}
	return 10 * Math.log10((255 * 255) / (error / ((a.length / 4) * 3)));
}

/** Every marker code in the file outside entropy-coded data, in order. */
function markers(bytes: Uint8Array): number[] {
	let found: number[] = [];
	let at = 2;
	while (at + 1 < bytes.length && bytes[at] === 0xff) {
		let marker = bytes[at + 1] ?? 0;
		found.push(marker);
		if (marker === 0xd9) break;
		at += 2 + (((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0));
		if (marker !== 0xda) continue;
		while (at + 1 < bytes.length && !(bytes[at] === 0xff && (bytes[at + 1] ?? 0) !== 0)) at += 1;
	}
	return found;
}

/** The payload of the first segment with `marker`. */
function segment(bytes: Uint8Array, marker: number): Uint8Array {
	let at = 2;
	while (at + 3 < bytes.length && bytes[at + 1] !== marker)
		at += 2 + (((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0));
	return bytes.subarray(at + 4, at + 2 + (((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0)));
}

describe("encode", () => {
	test.each([
		[{}, 32],
		[{ subsampling: "4:4:4" as const }, 40],
		[{ progressive: true }, 32],
		[{ quality: 100, subsampling: "4:4:4" as const, progressive: true }, 48],
	])("round-trips %o above %i dB", async (options, floor) => {
		let image = picture(67, 45);
		let decoded = unwrap(await decode(unwrap(await encode(image, options).bytes())).image());
		expect([decoded.width, decoded.height]).toEqual([67, 45]);
		expect(psnr(image.data, decoded.data)).toBeGreaterThan(floor);
	});

	test("writes a baseline JFIF file with one scan and its optimized tables", async () => {
		let bytes = unwrap(await encode(picture(32, 32)).bytes());
		expect(markers(bytes)).toEqual([0xe0, 0xdb, 0xdb, 0xc0, 0xc4, 0xc4, 0xc4, 0xc4, 0xda, 0xd9]);
		expect(String.fromCharCode(...segment(bytes, 0xe0).subarray(0, 4))).toBe("JFIF");
	});

	test("samples chroma at half resolution by default and in full for 4:4:4", async () => {
		let half = segment(unwrap(await encode(picture(16, 16)).bytes()), 0xc0);
		let full = segment(
			unwrap(await encode(picture(16, 16), { subsampling: "4:4:4" }).bytes()),
			0xc0,
		);
		expect([half[7], half[10], half[13]]).toEqual([0x22, 0x11, 0x11]);
		expect([full[7], full[10], full[13]]).toEqual([0x11, 0x11, 0x11]);
	});

	test("writes a progressive frame with a DC scan then four AC scans, each with its own table", async () => {
		let bytes = unwrap(await encode(picture(40, 24), { progressive: true }).bytes());
		let found = markers(bytes);
		expect(found.filter((marker) => marker === 0xc2)).toHaveLength(1);
		expect(found.filter((marker) => marker === 0xda)).toHaveLength(5);
		expect(unwrap(probe(bytes)).progressive).toBe(true);
	});

	test("scales the quantization tables as libjpeg's quality does", async () => {
		expect(scaleTable(LUMINANCE_QUANTIZATION, 50)).toEqual(LUMINANCE_QUANTIZATION);
		expect(scaleTable(LUMINANCE_QUANTIZATION, 100).every((value) => value === 1)).toBe(true);
		expect(Math.max(...scaleTable(LUMINANCE_QUANTIZATION, 1))).toBe(255);
		let table = segment(unwrap(await encode(picture(8, 8), { quality: 75 }).bytes()), 0xdb);
		expect([table[0], table[1]]).toEqual([0, 8]);
	});

	test("writes smaller files at lower quality", async () => {
		let image = picture(64, 64);
		let low = unwrap(await encode(image, { quality: 30 }).bytes());
		let high = unwrap(await encode(image, { quality: 95 }).bytes());
		expect(low.length).toBeLessThan(high.length);
	});

	test("composites transparent pixels onto the background", async () => {
		let image = picture(16, 16, 0);
		let white = unwrap(
			await decode(unwrap(await encode(image, { subsampling: "4:4:4" }).bytes())).image(),
		);
		let red = unwrap(
			await decode(
				unwrap(await encode(image, { subsampling: "4:4:4", background: [255, 0, 0] }).bytes()),
			).image(),
		);
		expect([...white.data.subarray(0, 3)].every((value) => value >= 253)).toBe(true);
		expect(red.data[0]).toBeGreaterThan(250);
		expect(red.data[1]).toBeLessThan(5);
	});

	test.each([
		[1, 1],
		[1, 31],
		[33, 1],
	])("encodes a %i×%i image", async (width, height) => {
		let decoded = unwrap(
			await decode(unwrap(await encode(picture(width, height)).bytes())).image(),
		);
		expect([decoded.width, decoded.height]).toEqual([width, height]);
	});

	test.each([
		["data", { width: 2, height: 2, data: new Uint8ClampedArray(4) }],
		["width", { width: 0, height: 2, data: new Uint8ClampedArray(0) }],
	])("fails the readers for an image with an invalid %s", async (field, source) => {
		await expectFailure(encode(source), "corrupt", field);
	});

	test("fails the readers for a dimension a frame header cannot hold", async () => {
		let source = { width: 65536, height: 1, data: new Uint8ClampedArray(65536 * 4) };
		await expectFailure(encode(source), "unsupported", "65536");
	});

	test.each([
		["options.quality", { quality: 0 }],
		["options.quality", { quality: 101 }],
		["options.quality", { quality: Number.NaN }],
		["options.subsampling", { subsampling: "4:2:2" as unknown as "4:4:4" }],
		["options.background", { background: [0, 0, 256] as const }],
		["options.background", { background: [0, 0] as unknown as [number, number, number] }],
	])("fails the readers for an invalid %s", async (option, options) => {
		await expectFailure(encode(picture(8, 8), options), "unsupported", option);
	});

	test("blob() is typed image/jpeg", async () => {
		let blob = unwrap(await encode(picture(8, 8)).blob());
		expect(blob.type).toBe("image/jpeg");
		expect(blob.size).toBeGreaterThan(0);
	});
});

describe("encode metadata", () => {
	/** A little-endian TIFF block: orientation 6 and a GPS directory whose latitude is `0x77` bytes. */
	function exifWithGPS(): Uint8Array {
		let bytes = new Uint8Array(8 + 2 + 24 + 4 + 18 + 24);
		let view = new DataView(bytes.buffer);
		bytes.set([0x49, 0x49, 42, 0, 8, 0, 0, 0]);
		view.setUint16(8, 2, true);
		view.setUint16(10, 0x0112, true);
		view.setUint16(12, 3, true);
		view.setUint32(14, 1, true);
		view.setUint16(18, 6, true);
		view.setUint16(22, 0x8825, true);
		view.setUint16(24, 4, true);
		view.setUint32(26, 1, true);
		view.setUint32(30, 38, true);
		view.setUint16(38, 1, true);
		view.setUint16(40, 2, true);
		view.setUint16(42, 5, true);
		view.setUint32(44, 3, true);
		view.setUint32(48, 56, true);
		bytes.fill(0x77, 56);
		return bytes;
	}

	/** An RGB profile header padded to `size` bytes, enough for `encode` to recognise it. */
	function rgbProfile(size: number): Uint8Array {
		let bytes = new Uint8Array(size).map((_, index) => index % 251);
		bytes.set([0x52, 0x47, 0x42, 0x20], 16);
		return bytes;
	}

	test("keeps the profile and the Exif without GPS from a decode", async () => {
		let icc = rgbProfile(70_000);
		let source = decoded(picture(16, 16), { metadata: { icc, exif: exifWithGPS() } });
		for (let options of [{}, { optimize: false }, { progressive: true }]) {
			let bytes = unwrap(await encode(source, { ...options, metadata: "keep" }).bytes());
			let info = unwrap(await decode(bytes).info());
			expect(info.metadata?.icc).toEqual(icc);
			expect(info.orientation).toBe(6);
			expect(info.metadata?.exif?.includes(0x77)).toBe(false);
		}
	});

	test("writes no metadata by default or from an Image", async () => {
		let source = decoded(picture(16, 16), {
			metadata: { icc: rgbProfile(200), exif: exifWithGPS() },
		});
		let stripped = unwrap(await decode(unwrap(await encode(source).bytes())).info());
		expect(stripped.metadata).toBeUndefined();
		let image = unwrap(await encode(picture(16, 16), { metadata: "keep" }).bytes());
		expect(unwrap(await decode(image).info()).metadata).toBeUndefined();
	});

	test("refuses an unknown metadata option", async () => {
		// @ts-expect-error -- an invalid option a JavaScript caller could pass
		await expectFailure(encode(picture(8, 8), { metadata: "all" }), "unsupported", "metadata");
	});
});
