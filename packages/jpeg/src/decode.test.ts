/**
 * Tests for `decode` against libjpeg-turbo's `djpeg` output for files written by `cjpeg` and
 * Pillow — every sampling layout, grayscale, RGB, CMYK, progressive and restart intervals —
 * plus Exif orientation, every failure code and mutated files that must fail as values.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";

/** Reads a fixture as bytes. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
}

/** A binary PPM (`P6`) or PGM (`P5`) reference as RGB triples. */
async function reference(
	name: string,
): Promise<{ width: number; height: number; rgb: Uint8Array }> {
	let bytes = await fixture(name);
	let header = /^P([56])\s+(\d+)\s+(\d+)\s+255\s/.exec(
		new TextDecoder("latin1").decode(bytes.subarray(0, 32)),
	);
	if (!header) return { width: 0, height: 0, rgb: new Uint8Array(0) };
	let channels = header[1] === "6" ? 3 : 1;
	let width = Number(header[2]);
	let height = Number(header[3]);
	let samples = bytes.subarray(header[0].length);
	let rgb = new Uint8Array(width * height * 3);
	for (let index = 0; index < width * height * 3; index++) {
		rgb[index] = samples[channels === 3 ? index : Math.floor(index / 3)] ?? 0;
	}
	return { width, height, rgb };
}

/** The largest difference between a decoded image's RGB and a reference's. */
function maxDifference(rgba: Uint8ClampedArray, rgb: Uint8Array): number {
	let max = 0;
	for (let pixel = 0; pixel < rgb.length / 3; pixel++) {
		for (let channel = 0; channel < 3; channel++) {
			max = Math.max(
				max,
				Math.abs((rgba[pixel * 4 + channel] ?? 0) - (rgb[pixel * 3 + channel] ?? 0)),
			);
		}
	}
	return max;
}

describe("decode", () => {
	test.each([
		["baseline-420.jpg", "baseline-420.ppm"],
		["baseline-422.jpg", "baseline-422.ppm"],
		["baseline-440.jpg", "baseline-440.ppm"],
		["baseline-411.jpg", "baseline-411.ppm"],
		["baseline-444.jpg", "baseline-444.ppm"],
		["narrow-420.jpg", "narrow-420.ppm"],
		["narrow-422.jpg", "narrow-422.ppm"],
		["grayscale.jpg", "grayscale.pgm"],
		["rgb.jpg", "rgb.ppm"],
		["rgb-jfif.jpg", "rgb-jfif.ppm"],
		["cmyk.jpg", "cmyk.ppm"],
		["progressive-420.jpg", "progressive-420.ppm"],
		["progressive-444.jpg", "progressive-444.ppm"],
		["progressive-grayscale.jpg", "progressive-grayscale.pgm"],
		["restart-rows.jpg", "restart-rows.ppm"],
		["restart-progressive.jpg", "restart-progressive.ppm"],
		["exif-orientation-6.jpg", "exif-orientation-6.ppm"],
	])("decodes %s like djpeg", async (name, expected) => {
		let image = unwrap(await decode(await fixture(name)).image());
		let { width, height, rgb } = await reference(expected);
		expect([image.width, image.height]).toEqual([width, height]);
		expect(image.data.length).toBe(width * height * 4);
		expect(maxDifference(image.data, rgb)).toBeLessThanOrEqual(2);
		expect(image.data.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true);
	});

	test("reads four components under an Adobe transform of 1 as YCCK, as libjpeg does", async () => {
		let original = await fixture("cmyk.jpg");
		let withTransform = async (transform: number) => {
			let bytes = original.slice();
			bytes[0x11] = transform;
			return unwrap(await decode(bytes).image()).data;
		};
		expect(await withTransform(1)).toEqual(await withTransform(2));
	});

	test("reports the Exif orientation and leaves the pixels as stored", async () => {
		let image = unwrap(await decode(await fixture("exif-orientation-6.jpg")).image());
		expect(image.orientation).toBe(6);
		expect([image.width, image.height]).toEqual([35, 27]);
	});

	test("reports orientation 1 for a file without Exif", async () => {
		expect(unwrap(await decode(await fixture("baseline-420.jpg")).image()).orientation).toBe(1);
	});

	test.each([
		["arithmetic.jpg", /arithmetic/],
		["precision-12.jpg", /12-bit/],
		["lossless.jpg", /lossless/],
	])("refuses %s as unsupported", async (name, message) => {
		let result = await decode(await fixture(name)).image();
		expect(isFailure(result) && result.error.code).toBe("unsupported");
		expect(isFailure(result) && result.error.message).toMatch(message);
	});

	test("refuses bytes that are not a JPEG as a format error", async () => {
		let result = await decode(new Uint8Array([0x89, 0x50, 0x4e, 0x47])).image();
		expect(isFailure(result) && result.error.format).toBe("jpeg");
		expect(isFailure(result) && result.error.code).toBe("format");
	});

	test.each([10, 200, 700, 1100])(
		"refuses a baseline file cut to %i bytes as truncated",
		async (length) => {
			let bytes = (await fixture("baseline-420.jpg")).subarray(0, length);
			let result = await decode(bytes).image();
			expect(isFailure(result) && result.error.code).toBe("truncated");
		},
	);

	test("refuses a progressive file cut between scans as truncated", async () => {
		let bytes = await fixture("progressive-420.jpg");
		let lastScan = 0;
		for (let index = 0; index + 1 < bytes.length; index++) {
			if (bytes[index] === 0xff && bytes[index + 1] === 0xda) lastScan = index;
		}
		let result = await decode(bytes.subarray(0, lastScan)).image();
		expect(isFailure(result) && result.error.code).toBe("truncated");
	});

	test("decodes a sequential file whose EOI marker is missing", async () => {
		let bytes = await fixture("baseline-444.jpg");
		expect(isSuccess(await decode(bytes.subarray(0, bytes.length - 2)).image())).toBe(true);
	});

	test("refuses entropy-coded data that matches no Huffman code as corrupt", async () => {
		let bytes = (await fixture("baseline-420.jpg")).slice();
		let scan = bytes.findIndex((byte, index) => byte === 0xff && bytes[index + 1] === 0xda);
		let data = scan + 2 + (((bytes[scan + 2] ?? 0) << 8) | (bytes[scan + 3] ?? 0));
		for (let index = data; index < bytes.length - 2; index += 2) bytes.set([0xff, 0x00], index);
		let result = await decode(bytes).image();
		expect(isFailure(result) && result.error.code).toBe("corrupt");
	});

	test("refuses a reserved marker as corrupt", async () => {
		let bytes = new Uint8Array([0xff, 0xd8, 0xff, 0x02, 0x00, 0x04, 0, 0, 0xff, 0xd9]);
		let result = await decode(bytes).image();
		expect(isFailure(result) && result.error.code).toBe("corrupt");
	});

	test("refuses a DHT table with more codes than its lengths hold as corrupt", async () => {
		let counts = [3, ...Array.from({ length: 15 }, () => 0)];
		let segment = [0xff, 0xc4, 0, 2 + 17 + 3, 0x00, ...counts, 0, 1, 2];
		let result = await decode(new Uint8Array([0xff, 0xd8, ...segment, 0xff, 0xd9])).image();
		expect(isFailure(result) && result.error.code).toBe("corrupt");
		expect(isFailure(result) && result.error.message).toMatch(/DHT/);
	});

	test("refuses a DC table holding a size above 15 as corrupt, as libjpeg does", async () => {
		let counts = [1, ...Array.from({ length: 15 }, () => 0)];
		let segment = [0xff, 0xc4, 0, 2 + 17 + 1, 0x00, ...counts, 16];
		let result = await decode(new Uint8Array([0xff, 0xd8, ...segment, 0xff, 0xd9])).image();
		expect(isFailure(result) && result.error.code).toBe("corrupt");
		expect(isFailure(result) && result.error.message).toMatch(/DHT/);
	});

	test("refuses a frame larger than 2^26 pixels before allocating it", async () => {
		let frame = [0xff, 0xc0, 0, 11, 8, 0xff, 0xff, 0xff, 0xff, 1, 1, 0x11, 0];
		let result = await decode(new Uint8Array([0xff, 0xd8, ...frame, 0xff, 0xd9])).image();
		expect(isFailure(result) && result.error.code).toBe("unsupported");
	});

	test("fails as a value on every mutated file, never throwing", async () => {
		let seed = 1;
		let random = (limit: number): number => {
			seed = (seed * 1103515245 + 12345) % 2 ** 31;
			return seed % limit;
		};
		for (let name of ["baseline-420.jpg", "progressive-420.jpg", "restart-progressive.jpg"]) {
			let original = await fixture(name);
			for (let round = 0; round < 150; round++) {
				let bytes = original.slice();
				for (let flip = 0; flip < 4; flip++) bytes[random(bytes.length)] = random(256);
				let result = await decode(bytes).image();
				expect(["success", "failure"]).toContain(result.status);
			}
		}
	});
});

describe("decode metadata", () => {
	test("converts CMYK through the embedded profile like lcms2", async () => {
		let decoding = decode(await fixture("cmyk-icc.jpg"));
		let image = unwrap(await decoding.image());
		let { rgb } = await reference("cmyk-icc.ppm");
		expect(maxDifference(image.data, rgb)).toBeLessThanOrEqual(3);
		expect(image.data.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true);
		let plain = unwrap(await decode(await fixture("cmyk.jpg")).image());
		expect(maxDifference(plain.data, rgb)).toBeGreaterThan(3);
	});

	test("joins an ICC profile from APP2 pieces stored out of order, and reads XMP", async () => {
		let info = unwrap(await decode(await fixture("cmyk-icc.jpg")).info());
		let icc = info.metadata?.icc ?? new Uint8Array(0);
		let view = new DataView(icc.buffer, icc.byteOffset, icc.byteLength);
		expect(icc.length).toBe(8464);
		expect(icc.length).toBe(view.getUint32(0));
		expect(new TextDecoder().decode(icc.subarray(16, 20))).toBe("CMYK");
		expect(new TextDecoder().decode(icc.subarray(36, 40))).toBe("acsp");
		expect(new TextDecoder().decode(info.metadata?.xmp)).toMatch(/^<x:xmpmeta/);
		expect(info.metadata?.exif).toBeUndefined();
		expect(info.orientation).toBeUndefined();
	});

	test("leaves out a profile with a missing piece and converts CMYK naively", async () => {
		let bytes = await fixture("cmyk-icc.jpg");
		let broken = bytes.slice();
		let second = findBytes(broken, "ICC_PROFILE\0");
		broken[second + 12] = 3;
		let decoding = decode(broken);
		expect(unwrap(await decoding.info()).metadata?.icc).toBeUndefined();
		let plain = unwrap(await decode(await fixture("cmyk.jpg")).image());
		expect(unwrap(await decoding.image()).data).toEqual(plain.data);
	});

	test("reports the Exif block and its orientation in the header", async () => {
		let info = unwrap(await decode(await fixture("exif-orientation-6.jpg")).info());
		expect(info.orientation).toBe(6);
		let exif = info.metadata?.exif;
		expect(exif && String.fromCharCode(exif[0] ?? 0, exif[1] ?? 0)).toMatch(/^(II|MM)$/);
	});
});

/** The offset of the first occurrence of `text`'s Latin-1 bytes in `bytes`. */
function findBytes(bytes: Uint8Array, text: string): number {
	let needle = Array.from(new TextEncoder().encode(text));
	for (let at = 0; at + needle.length <= bytes.length; at++) {
		if (needle.every((byte, index) => bytes[at + index] === byte)) return at;
	}
	return -1;
}
