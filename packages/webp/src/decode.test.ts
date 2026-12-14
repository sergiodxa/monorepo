/**
 * Tests for `decode` against files written by libwebp's `cwebp` and `webpmux`, compared with
 * libwebp's own decode: lossless bit for bit, lossy within its conversion tolerance, plus
 * every alpha filter, an animation, containers assembled here, and each failure code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { ImageError } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";

/** The bytes of `fixtures/<name>`. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
}

/** The largest per-channel difference between two RGBA buffers of equal length. */
function maxDifference(a: Uint8ClampedArray, b: Uint8Array): number {
	let max = 0;
	for (let index = 0; index < a.length; index++) {
		max = Math.max(max, Math.abs((a[index] as number) - (b[index] as number)));
	}
	return max;
}

/** A file's chunks as `[tag, payload]` pairs, in order. */
function chunksOf(bytes: Uint8Array): Array<[string, Uint8Array]> {
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let chunks: Array<[string, Uint8Array]> = [];
	let offset = 12;
	while (offset + 8 <= bytes.length) {
		let size = view.getUint32(offset + 4, true);
		let tag = String.fromCharCode(...bytes.subarray(offset, offset + 4));
		chunks.push([tag, bytes.subarray(offset + 8, offset + 8 + size)]);
		offset += 8 + size + (size & 1);
	}
	return chunks;
}

/** A RIFF WEBP file around `chunks`, each padded to an even length. */
function riff(chunks: Array<[string, Uint8Array]>): Uint8Array {
	let size = 4 + chunks.reduce((total, [, data]) => total + 8 + data.length + (data.length & 1), 0);
	let bytes = new Uint8Array(8 + size);
	let view = new DataView(bytes.buffer);
	bytes.set(new TextEncoder().encode("RIFF"), 0);
	view.setUint32(4, size, true);
	bytes.set(new TextEncoder().encode("WEBP"), 8);
	let offset = 12;
	for (let [tag, data] of chunks) {
		bytes.set(new TextEncoder().encode(tag), offset);
		view.setUint32(offset + 4, data.length, true);
		bytes.set(data, offset + 8);
		offset += 8 + data.length + (data.length & 1);
	}
	return bytes;
}

/** A `VP8X` payload for a `width` by `height` canvas with `flags`. */
function vp8x(flags: number, width: number, height: number): Uint8Array {
	let data = new Uint8Array(10);
	data[0] = flags;
	data.set([(width - 1) & 0xff, ((width - 1) >> 8) & 0xff, (width - 1) >> 16], 4);
	data.set([(height - 1) & 0xff, ((height - 1) >> 8) & 0xff, (height - 1) >> 16], 7);
	return data;
}

/** The payload of the first chunk tagged `tag` in a fixture. */
async function chunkOf(name: string, tag: string): Promise<Uint8Array> {
	let found = chunksOf(await fixture(name)).find(([chunk]) => chunk === tag);
	if (!found) throw new Error(`${name} has no ${tag} chunk`);
	return found[1];
}

/** Decodes `bytes` and returns the error code it fails with. */
async function failureCode(bytes: Uint8Array): Promise<ImageError.Code | undefined> {
	let result = await decode(bytes).image();
	if (!isFailure(result)) return undefined;
	expect(result.error).toBeInstanceOf(ImageError);
	expect(result.error.format).toBe("webp");
	return result.error.code;
}

describe("lossless", () => {
	test.each([
		["lossless-z0", "subtract-green and predictor transforms"],
		["lossless-z9", "predictor and cross-color transforms"],
		["lossless-alpha", "alpha, predictor, cross-color and a color cache"],
		["lossless-meta", "an entropy image selecting prefix codes per block"],
		["lossless-pal2", "a 2-color palette, 8 pixels bundled per byte"],
		["lossless-pal4", "a 4-color palette, 4 pixels bundled per byte"],
		["lossless-pal13", "a 13-color palette with alpha, 2 pixels per byte"],
		["lossless-pal200", "a palette over 16 colors and a color cache"],
	])("%s (%s) matches libwebp bit for bit", async (name) => {
		let image = unwrap(await decode(await fixture(`${name}.webp`)).image());
		let reference = await fixture(`${name}.rgba`);
		expect(image.data.length).toBe(reference.length);
		expect(maxDifference(image.data, reference)).toBe(0);
		expect(image.animated).toBe(false);
	});
});

describe("lossy", () => {
	test.each([
		["lossy-strong", "normal loop filter and 4 segments"],
		["lossy-simple", "simple loop filter with sharpness"],
		["lossy-nofilter", "no loop filter, one segment"],
		["lossy-low", "low quality, strongest filter"],
		["lossy-alpha", "VP8L-compressed alpha"],
		["lossy-alpha-filtered", "alpha with the pre-processing flag"],
	])("%s (%s) matches libwebp within 2 per channel", async (name) => {
		let image = unwrap(await decode(await fixture(`${name}.webp`)).image());
		let reference = await fixture(`${name}.rgba`);
		expect(image.data.length).toBe(reference.length);
		expect(maxDifference(image.data, reference)).toBeLessThanOrEqual(2);
	});

	test.each(["none", "horizontal", "vertical", "gradient"])(
		"raw alpha with the %s filter decodes to the same pixels",
		async (filter) => {
			let image = unwrap(await decode(await fixture(`alpha-${filter}.webp`)).image());
			let reference = await fixture("alpha-none.rgba");
			expect(maxDifference(image.data, reference)).toBeLessThanOrEqual(2);
			for (let index = 3; index < reference.length; index += 4) {
				expect(image.data[index]).toBe(reference[index]);
			}
		},
	);
});

describe("containers", () => {
	test("an animation yields its first frame at its offset on a transparent canvas", async () => {
		let image = unwrap(await decode(await fixture("animated.webp")).image());
		expect([image.width, image.height, image.animated]).toEqual([24, 20, true]);
		expect(maxDifference(image.data, await fixture("animated.rgba"))).toBe(0);
		expect([...image.data.subarray(0, 4)]).toEqual([0, 0, 0, 0]);
	});

	test("a still VP8X image reads past ICC, Exif, XMP and unknown chunks", async () => {
		let vp8l = await chunkOf("lossless-z9.webp", "VP8L");
		let bytes = riff([
			["VP8X", vp8x(0x2c, 45, 37)],
			["ICCP", new Uint8Array(7)],
			["ABCD", new Uint8Array(3)],
			["VP8L", vp8l],
			["EXIF", new Uint8Array(5)],
			["XMP ", new Uint8Array(4)],
		]);
		let image = unwrap(await decode(bytes).image());
		expect(maxDifference(image.data, await fixture("lossless-z9.rgba"))).toBe(0);
	});

	test("bytes after the RIFF payload are ignored", async () => {
		let bytes = await fixture("lossy-strong.webp");
		let padded = new Uint8Array(bytes.length + 9);
		padded.set(bytes);
		padded.fill(0xff, bytes.length);
		let image = unwrap(await decode(padded).image());
		expect(maxDifference(image.data, await fixture("lossy-strong.rgba"))).toBeLessThanOrEqual(2);
	});

	test("the last ALPH before the bitstream gives a still image its alpha, as libwebp reads it", async () => {
		let header = vp8x(0x10, 37, 29);
		let alph = await chunkOf("lossy-alpha.webp", "ALPH");
		let vp8 = await chunkOf("lossy-alpha.webp", "VP8 ");
		let flat = new Uint8Array(1 + 37 * 29).fill(7);
		flat[0] = 0;
		let expected = await fixture("lossy-alpha.rgba");
		let last = unwrap(
			await decode(
				riff([
					["VP8X", header],
					["ALPH", flat],
					["ALPH", alph],
					["VP8 ", vp8],
				]),
			).image(),
		);
		for (let index = 3; index < expected.length; index += 4) {
			expect(last.data[index]).toBe(expected[index]);
		}
		let flatLast = unwrap(
			await decode(
				riff([
					["VP8X", header],
					["ALPH", alph],
					["ALPH", flat],
					["VP8 ", vp8],
				]),
			).image(),
		);
		for (let index = 3; index < flatLast.data.length; index += 4) {
			expect(flatLast.data[index]).toBe(7);
		}
	});

	test("a lossy image without ALPH in a VP8X container is opaque", async () => {
		let bytes = riff([
			["VP8X", vp8x(0, 45, 37)],
			["VP8 ", await chunkOf("lossy-strong.webp", "VP8 ")],
		]);
		let image = unwrap(await decode(bytes).image());
		for (let index = 3; index < image.data.length; index += 4) expect(image.data[index]).toBe(255);
	});
});

describe("failures", () => {
	test("bytes that are not WebP fail as format", async () => {
		expect(await failureCode(new Uint8Array(0))).toBe("format");
		expect(await failureCode(new TextEncoder().encode("RIFF\0\0\0\0WAVEfmt "))).toBe("format");
		expect(
			await failureCode(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 0)),
		).toBe("format");
	});

	test.each(["lossless-z9", "lossy-strong", "lossy-alpha", "animated"])(
		"%s cut short fails as truncated",
		async (name) => {
			let bytes = await fixture(`${name}.webp`);
			for (let length of [12, 20, 30, Math.floor(bytes.length / 2), bytes.length - 1]) {
				expect(await failureCode(bytes.subarray(0, length))).toBe("truncated");
			}
		},
	);

	test("a VP8L stream cut short inside a complete container fails as truncated", async () => {
		let vp8l = await chunkOf("lossless-z9.webp", "VP8L");
		expect(await failureCode(riff([["VP8L", vp8l.subarray(0, vp8l.length >> 1)]]))).toBe(
			"truncated",
		);
	});

	test("a VP8 frame cut short inside a complete container fails as truncated", async () => {
		let vp8 = await chunkOf("lossy-low.webp", "VP8 ");
		expect(await failureCode(riff([["VP8 ", vp8.subarray(0, vp8.length - 60)]]))).toBe("truncated");
		expect(await failureCode(riff([["VP8 ", vp8.subarray(0, 40)]]))).toBe("truncated");
	});

	test("a wrong VP8L signature or version fails as corrupt", async () => {
		let vp8l = (await chunkOf("lossless-z9.webp", "VP8L")).slice();
		vp8l[0] = 0x2e;
		expect(await failureCode(riff([["VP8L", vp8l]]))).toBe("corrupt");
		let versioned = (await chunkOf("lossless-z9.webp", "VP8L")).slice();
		versioned[4] = (versioned[4] as number) | 0x20;
		expect(await failureCode(riff([["VP8L", versioned]]))).toBe("corrupt");
	});

	test("a wrong VP8 start code fails as corrupt and an interframe as unsupported", async () => {
		let vp8 = (await chunkOf("lossy-strong.webp", "VP8 ")).slice();
		vp8[3] = 0;
		expect(await failureCode(riff([["VP8 ", vp8]]))).toBe("corrupt");
		let interframe = (await chunkOf("lossy-strong.webp", "VP8 ")).slice();
		interframe[0] = (interframe[0] as number) | 1;
		expect(await failureCode(riff([["VP8 ", interframe]]))).toBe("unsupported");
	});

	test("an unknown first chunk, a missing image and a size mismatch fail as corrupt", async () => {
		let vp8l = await chunkOf("lossless-z9.webp", "VP8L");
		expect(
			await failureCode(
				riff([
					["JUNK", new Uint8Array(4)],
					["VP8L", vp8l],
				]),
			),
		).toBe("corrupt");
		expect(
			await failureCode(
				riff([
					["VP8X", vp8x(0, 45, 37)],
					["EXIF", new Uint8Array(4)],
				]),
			),
		).toBe("corrupt");
		expect(
			await failureCode(
				riff([
					["VP8X", vp8x(0, 46, 37)],
					["VP8L", vp8l],
				]),
			),
		).toBe("corrupt");
		expect(
			await failureCode(
				riff([
					["VP8X", vp8x(0x02, 45, 37)],
					["ANIM", new Uint8Array(6)],
				]),
			),
		).toBe("corrupt");
	});

	test("an ALPH header with reserved bits fails as corrupt", async () => {
		let alph = (await chunkOf("alpha-none.webp", "ALPH")).slice();
		alph[0] = 0xc0;
		let bytes = riff([
			["VP8X", vp8x(0x10, 37, 29)],
			["ALPH", alph],
			["VP8 ", await chunkOf("alpha-none.webp", "VP8 ")],
		]);
		expect(await failureCode(bytes)).toBe("corrupt");
	});

	test("an ANMF frame past the canvas fails as corrupt", async () => {
		let anmf = (await chunkOf("animated.webp", "ANMF")).slice();
		anmf[0] = 20;
		let bytes = riff([
			["VP8X", vp8x(0x02, 24, 20)],
			["ANIM", new Uint8Array(6)],
			["ANMF", anmf],
		]);
		expect(await failureCode(bytes)).toBe("corrupt");
	});

	test("a frame far larger than its data fails before its pixels are allocated", async () => {
		let vp8 = (await chunkOf("lossy-strong.webp", "VP8 ")).slice();
		vp8.set([0xff, 0x3f, 0xff, 0x3f], 6);
		expect(await failureCode(riff([["VP8 ", vp8]]))).toBe("truncated");
		let vp8l = await chunkOf("lossless-z9.webp", "VP8L");
		expect(
			await failureCode(
				riff([
					["VP8X", vp8x(0, 1 << 20, 1 << 20)],
					["VP8L", vp8l],
				]),
			),
		).toBe("unsupported");
	});

	test("mutated files always resolve to an image or an ImageError", async () => {
		let random = 12345;
		let next = () => {
			random = (Math.imul(random, 1103515245) + 12345) >>> 0;
			return random;
		};
		for (let name of [
			"lossless-alpha",
			"lossless-meta",
			"lossless-pal13",
			"lossy-strong",
			"lossy-alpha",
			"animated",
		]) {
			let original = await fixture(`${name}.webp`);
			for (let round = 0; round < 40; round++) {
				let bytes = original.slice();
				for (let flips = 0; flips < 1 + (round % 4); flips++) {
					let index = 20 + (next() % (bytes.length - 20));
					bytes[index] = next() & 0xff;
				}
				let result = await decode(bytes).image();
				if (isFailure(result)) expect(result.error).toBeInstanceOf(ImageError);
				else expect(result.data.data.length).toBe(result.data.width * result.data.height * 4);
			}
		}
	});
});
