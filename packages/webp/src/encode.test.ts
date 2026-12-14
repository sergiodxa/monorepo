/**
 * Tests for `encode`: lossless files decode exactly and lossy ones close to the input, through
 * this package's decoder and `dwebp` where installed; alpha, palettes, sources, kept metadata,
 * and the aborts, options and sizes that fail the readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Image } from "@sdxc/image";

import { decoded, EncodedImage, ImageError } from "@sdxc/image";
import { isFailure, unwrap, wrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { webp } from "./codec.js";
import { decode } from "./decode.js";
import { encode } from "./encode.js";

/** An image whose pixels follow `pixel(x, y)`, which returns `[r, g, b, a]`. */
function image(width: number, height: number, pixel: (x: number, y: number) => number[]): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) data.set(pixel(x, y), (y * width + x) * 4);
	}
	return { width, height, data };
}

/** A deterministic pseudo-random generator, so a failing case can be rerun. */
function random(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state / 2 ** 32;
	};
}

/** A smooth photo-like image with some noise, opaque unless `alpha` is set. */
function photo(width: number, height: number, alpha = false): Image {
	let next = random(width * 31 + height);
	return image(width, height, (x, y) => [
		(128 + 100 * Math.sin(x / 9) + next() * 12) | 0,
		(128 + 90 * Math.cos(y / 7) + next() * 12) | 0,
		((x * y) / 40 + next() * 12) & 255,
		alpha ? (x * 255) / Math.max(1, width - 1) : 255,
	]);
}

/** The file `encode` wrote, failing the test on an encode error. */
async function encoded(input: Parameters<typeof encode>[0], options: Parameters<typeof encode>[1]) {
	return unwrap(await encode(input, options).bytes());
}

/** The pixels `decode` reads back from `bytes`. */
async function readBack(bytes: Uint8Array): Promise<Uint8ClampedArray> {
	return unwrap(await decode(bytes).image()).data;
}

/** The first chunk's tag and payload. */
function firstChunk(bytes: Uint8Array): [string, Uint8Array] {
	let size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(16, true);
	return [String.fromCharCode(...bytes.subarray(12, 16)), bytes.subarray(20, 20 + size)];
}

/**
 * Asserts that `encode` returned readers that fail with an `ImageError` of `code` whose
 * message contains `text`.
 */
async function expectFailure(result: EncodedImage, code: string, text: string): Promise<void> {
	expect(result).toBeInstanceOf(EncodedImage);
	let bytes = await result.bytes();
	if (!isFailure(bytes)) throw new Error("Expected the encode to fail");
	expect(bytes.error).toBeInstanceOf(ImageError);
	expect(bytes.error).toMatchObject({ format: "webp", code });
	expect(bytes.error.message).toContain(text);
}

/** Whether libwebp's `dwebp` is on PATH. */
const HAS_DWEBP = !isFailure(wrap(() => execFileSync("dwebp", ["-version"], { stdio: "ignore" })));

/** The RGBA pixels `dwebp` decodes `bytes` to, through a PAM file. */
function dwebp(bytes: Uint8Array): Uint8Array {
	let directory = mkdtempSync(join(tmpdir(), "sdxc-webp-encode-"));
	try {
		let input = join(directory, "image.webp");
		let output = join(directory, "image.pam");
		writeFileSync(input, bytes);
		execFileSync("dwebp", ["-quiet", input, "-pam", "-o", output]);
		let pam = readFileSync(output);
		let end = pam.indexOf("ENDHDR\n") + 7;
		return new Uint8Array(pam.subarray(end));
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
}

describe("lossless", () => {
	test.each([
		["photo", photo(97, 61)],
		["photo with alpha", photo(64, 40, true)],
		["solid", image(40, 30, () => [10, 200, 30, 255])],
		["single pixel", image(1, 1, () => [1, 2, 3, 4])],
		["one row", photo(300, 1)],
		["one column", photo(1, 300)],
		["fully transparent with color underneath", image(20, 20, (x, y) => [x, y, x ^ y, 0])],
	])("round-trips %s exactly", async (_, input) => {
		let bytes = await encoded(input, { lossless: true });
		expect(firstChunk(bytes)[0]).toBe("VP8L");
		expect(await readBack(bytes)).toEqual(input.data);
	});

	test.each([0, 1, 2, 3, 4, 5, 6])("round-trips at effort %i", async (effort) => {
		let input = photo(130, 90, true);
		let bytes = await encoded(input, { lossless: true, effort });
		expect(await readBack(bytes)).toEqual(input.data);
	});

	test("spends fewer bytes at higher effort", async () => {
		let input = photo(160, 120);
		let fast = (await encoded(input, { lossless: true, effort: 0 })).length;
		let small = (await encoded(input, { lossless: true, effort: 6 })).length;
		expect(small).toBeLessThan(fast);
	});

	test.each([2, 3, 4, 13, 16, 17, 200, 256])("color indexes %i colors", async (colors) => {
		let input = image(37, 23, (x, y) => {
			let index = (x * 7 + y * 3) % colors;
			return [index * 5, 255 - index, (index * 37) & 255, 255];
		});
		let bytes = await encoded(input, { lossless: true });
		let stream = firstChunk(bytes)[1];
		expect((stream[5] as number) & 1).toBe(1);
		expect(((stream[5] as number) >> 1) & 3).toBe(3);
		expect(await readBack(bytes)).toEqual(input.data);
	});

	test("writes the dimension limits and refuses one past them", async () => {
		for (let input of [photo(16383, 1), photo(1, 16383)]) {
			let bytes = await encoded(input, { lossless: true, effort: 0 });
			expect(await readBack(bytes)).toEqual(input.data);
		}
		await expectFailure(
			encode(
				image(16384, 1, () => [0, 0, 0, 255]),
				{ lossless: true },
			),
			"unsupported",
			"16383",
		);
	});

	test("never throws on random images, and round-trips them", async () => {
		let next = random(7);
		for (let round = 0; round < 25; round++) {
			let width = 1 + Math.floor(next() * 40);
			let height = 1 + Math.floor(next() * 40);
			let colors = 1 + Math.floor(next() * 400);
			let palette = Array.from({ length: colors }, () => [
				Math.floor(next() * 256),
				Math.floor(next() * 256),
				Math.floor(next() * 256),
				next() < 0.3 ? Math.floor(next() * 256) : 255,
			]);
			let input = image(width, height, () => palette[Math.floor(next() * colors)] as number[]);
			let effort = Math.floor(next() * 7);
			let bytes = await encoded(input, { lossless: true, effort });
			expect(await readBack(bytes)).toEqual(input.data);
		}
	});

	test.skipIf(!HAS_DWEBP)("decodes to the same pixels in dwebp", async () => {
		for (let input of [
			photo(97, 61, true),
			image(33, 21, (x, y) => ((x ^ y) & 1 ? [255, 255, 255, 255] : [0, 0, 0, 255])),
		]) {
			let bytes = await encoded(input, { lossless: true });
			expect(dwebp(bytes)).toEqual(new Uint8Array(input.data.buffer));
		}
	});
});

/** The peak signal-to-noise ratio of `actual` against `expected` over RGB, in decibels. */
function psnr(expected: Uint8ClampedArray, actual: Uint8ClampedArray | Uint8Array): number {
	let error = 0;
	let count = 0;
	for (let index = 0; index < expected.length; index++) {
		if ((index & 3) === 3) continue;
		let difference = (expected[index] as number) - (actual[index] as number);
		error += difference * difference;
		count++;
	}
	return error === 0 ? Infinity : 10 * Math.log10((255 * 255 * count) / error);
}

/** The alpha bytes of RGBA `data`. */
function alphaOf(data: Uint8ClampedArray | Uint8Array): number[] {
	return Array.from(data.filter((_, index) => (index & 3) === 3));
}

describe("lossy", () => {
	test("is the default, and decodes close to the input", async () => {
		let input = photo(97, 61);
		let bytes = await encoded(input, {});
		expect(firstChunk(bytes)[0]).toBe("VP8 ");
		expect(psnr(input.data, await readBack(bytes))).toBeGreaterThan(30);
	});

	test.each([0, 1, 2, 3, 4, 5, 6])("decodes close to the input at effort %i", async (effort) => {
		let input = photo(70, 50);
		let bytes = await encoded(input, { effort });
		expect(psnr(input.data, await readBack(bytes))).toBeGreaterThan(30);
	});

	test("spends more bytes and keeps more detail at higher quality", async () => {
		let input = photo(96, 64);
		let low = await encoded(input, { quality: 10 });
		let high = await encoded(input, { quality: 95 });
		expect(high.length).toBeGreaterThan(low.length);
		let lowScore = psnr(input.data, await readBack(low));
		expect(psnr(input.data, await readBack(high))).toBeGreaterThan(lowScore + 5);
	});

	test.each([
		[1, 1],
		[17, 9],
		[1, 300],
		[300, 1],
		[16383, 1],
		[1, 16383],
	])("writes a %i×%i image", async (width, height) => {
		let input = photo(width, height);
		let bytes = await encoded(input, { effort: 1 });
		let output = unwrap(await decode(bytes).image());
		expect([output.width, output.height]).toEqual([width, height]);
		expect(psnr(input.data, output.data)).toBeGreaterThan(24);
	});

	test("writes a solid image in a few dozen bytes, exactly", async () => {
		let input = image(64, 64, () => [200, 100, 50, 255]);
		let bytes = await encoded(input, {});
		expect(bytes.length).toBeLessThan(100);
		expect(psnr(input.data, await readBack(bytes))).toBeGreaterThan(40);
	});

	test("keeps alpha exactly by default, in an ALPH chunk", async () => {
		let input = photo(64, 40, true);
		let bytes = await encoded(input, {});
		expect(firstChunk(bytes)[0]).toBe("VP8X");
		let output = await readBack(bytes);
		expect(alphaOf(output)).toEqual(alphaOf(input.data));
		expect(psnr(input.data, output)).toBeGreaterThan(30);
	});

	test("reduces alpha levels at a lower alphaQuality, keeping 0 and 255", async () => {
		let input = image(64, 32, (x, y) => [
			x * 4,
			y * 8,
			90,
			Math.min(255, Math.max(0, (y - 8) * 32 + x)),
		]);
		let output = await readBack(await encoded(input, { alphaQuality: 20 }));
		let alpha = alphaOf(output);
		let expected = alphaOf(input.data);
		expect(new Set(alpha).size).toBeLessThanOrEqual(6);
		for (let index = 0; index < alpha.length; index++) {
			if (expected[index] === 0 || expected[index] === 255) {
				expect(alpha[index]).toBe(expected[index]);
			} else
				expect(Math.abs((alpha[index] as number) - (expected[index] as number))).toBeLessThan(40);
		}
	});

	test("never throws on random images", async () => {
		let next = random(11);
		for (let round = 0; round < 25; round++) {
			let width = 1 + Math.floor(next() * 50);
			let height = 1 + Math.floor(next() * 50);
			let translucent = next() < 0.4;
			let input = image(width, height, () => [
				Math.floor(next() * 256),
				Math.floor(next() * 256),
				Math.floor(next() * 256),
				translucent ? Math.floor(next() * 256) : 255,
			]);
			let options = {
				quality: Math.floor(next() * 101),
				alphaQuality: Math.floor(next() * 101),
				effort: Math.floor(next() * 7),
			};
			let output = unwrap(await decode(await encoded(input, options)).image());
			expect(output.data.length).toBe(input.data.length);
		}
	});

	test.skipIf(!HAS_DWEBP)("decodes to the same pixels in dwebp as here", async () => {
		for (let input of [photo(97, 61), photo(50, 33, true), photo(16, 16)]) {
			for (let effort of [0, 4, 6]) {
				let bytes = await encoded(input, { effort });
				expect(dwebp(bytes)).toEqual(new Uint8Array((await readBack(bytes)).buffer));
			}
		}
	});
});

describe("sources", () => {
	test("encodes a DecodedImage once it has decoded", async () => {
		let input = photo(50, 40, true);
		let bytes = await encoded(decoded(input), { lossless: true });
		expect(await readBack(bytes)).toEqual(input.data);
	});

	test("transcodes a WebP decode in progress", async () => {
		let input = photo(50, 40);
		let first = await encoded(input, { lossless: true });
		let second = await encoded(decode(first), { lossless: true });
		expect(await readBack(second)).toEqual(input.data);
	});

	test("encodes through the webp codec, typed image/webp", async () => {
		let blob = unwrap(await webp.encode(photo(8, 8), { lossless: true }).blob());
		expect(blob.type).toBe("image/webp");
	});
});

describe("readers", () => {
	test("streams the same bytes bytes() returns, and fires load", async () => {
		let result = encode(photo(64, 64), { lossless: true });
		let loaded = new Promise<void>((resolve) => result.addEventListener("load", () => resolve()));
		let chunks: Uint8Array[] = [];
		for await (let chunk of result.stream()) chunks.push(chunk);
		let joined = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
		let offset = 0;
		for (let chunk of chunks) {
			joined.set(chunk, offset);
			offset += chunk.length;
		}
		expect(joined).toEqual(unwrap(await result.bytes()));
		await loaded;
	});

	test("reports progress while it slices", async () => {
		let result = encode(photo(400, 300), { lossless: true, budget: 0 });
		let progress = 0;
		result.addEventListener("progress", () => progress++);
		unwrap(await result.bytes());
		expect(progress).toBeGreaterThan(0);
	});

	test("fails with aborted when the signal aborts mid-encode", async () => {
		let controller = new AbortController();
		let result = encode(photo(400, 300), {
			lossless: true,
			budget: 0,
			signal: controller.signal,
		});
		let errors: ImageError[] = [];
		result.addEventListener("error", (event) => errors.push(event.error));
		let bytes = result.bytes();
		await new Promise((resolve) => setTimeout(resolve, 0));
		controller.abort();
		let outcome = await bytes;
		if (!isFailure(outcome)) throw new Error("Expected the encode to abort");
		expect(outcome.error.code).toBe("aborted");
		expect(errors).toHaveLength(1);
	});

	test("fails with aborted when the signal is already aborted", async () => {
		let result = encode(photo(8, 8), { lossless: true, signal: AbortSignal.abort() });
		await expectFailure(result, "aborted", "");
	});
});

/** A big-endian TIFF block: orientation 8 and a GPS directory whose latitude is `0x77` bytes. */
function exifWithGPS(): Uint8Array {
	let bytes = new Uint8Array(8 + 2 + 24 + 4 + 18 + 24);
	let view = new DataView(bytes.buffer);
	bytes.set([0x4d, 0x4d, 0, 42, 0, 0, 0, 8]);
	view.setUint16(8, 2);
	view.setUint16(10, 0x0112);
	view.setUint16(12, 3);
	view.setUint32(14, 1);
	view.setUint16(18, 8);
	view.setUint16(22, 0x8825);
	view.setUint16(24, 4);
	view.setUint32(26, 1);
	view.setUint32(30, 38);
	view.setUint16(38, 1);
	view.setUint16(40, 2);
	view.setUint16(42, 5);
	view.setUint32(44, 3);
	view.setUint32(48, 56);
	bytes.fill(0x77, 56);
	return bytes;
}

/** An RGB profile header padded to `size` bytes, enough for `encode` to recognise it. */
function rgbProfile(size: number): Uint8Array {
	let bytes = new Uint8Array(size).map((_, index) => index % 251);
	bytes.set([0x52, 0x47, 0x42, 0x20], 16);
	return bytes;
}

/** The tags of the file's chunks in order. */
function chunkTags(bytes: Uint8Array): string[] {
	let view = new DataView(bytes.buffer, bytes.byteOffset);
	let tags: string[] = [];
	for (let offset = 12; offset + 8 <= bytes.length;) {
		let size = view.getUint32(offset + 4, true);
		tags.push(String.fromCharCode(...bytes.subarray(offset, offset + 4)));
		offset += 8 + size + (size & 1);
	}
	return tags;
}

describe("metadata", () => {
	test("keeps the profile and GPS-free Exif that decode reads back", async () => {
		let icc = rgbProfile(3001);
		let input = photo(33, 17);
		let source = decoded(input, { metadata: { icc, exif: exifWithGPS() } });
		let bytes = await encoded(source, { lossless: true, metadata: "keep" });
		expect(chunkTags(bytes)).toEqual(["VP8X", "ICCP", "VP8L", "EXIF"]);
		let decoding = decode(bytes);
		expect(unwrap(await decoding.image()).data).toEqual(input.data);
		let info = unwrap(await decoding.info());
		expect(info.metadata?.icc).toEqual(icc);
		expect(info.orientation).toBe(8);
		expect(info.metadata?.exif?.includes(0x77)).toBe(false);
	});

	test("writes no metadata by default", async () => {
		let source = decoded(photo(8, 8), { metadata: { icc: rgbProfile(200), exif: exifWithGPS() } });
		let bytes = await encoded(source, { lossless: true });
		expect(chunkTags(bytes)).toEqual(["VP8L"]);
		let info = unwrap(await decode(bytes).info());
		expect(info.metadata).toBeUndefined();
		expect(info.orientation).toBeUndefined();
	});

	test("writes only the metadata the source has, and none for an Image", async () => {
		let source = decoded(photo(8, 8), { metadata: { exif: exifWithGPS() } });
		let bytes = await encoded(source, { lossless: true, metadata: "keep" });
		expect(chunkTags(bytes)).toEqual(["VP8X", "VP8L", "EXIF"]);
		let plain = await encoded(photo(8, 8), { lossless: true, metadata: "keep" });
		expect(chunkTags(plain)).toEqual(["VP8L"]);
	});

	test.skipIf(!HAS_DWEBP)("decodes with metadata in dwebp", async () => {
		let input = photo(21, 13, true);
		let source = decoded(input, { metadata: { icc: rgbProfile(500), exif: exifWithGPS() } });
		let bytes = await encoded(source, { lossless: true, metadata: "keep" });
		expect(dwebp(bytes)).toEqual(new Uint8Array(input.data.buffer));
	});
});

describe("options", () => {
	test.each([
		[{ effort: 7 }, "options.effort"],
		[{ effort: 2.5 }, "options.effort"],
		[{ lossless: "yes" as unknown as boolean }, "options.lossless"],
		[{ metadata: "all" as unknown as "keep" }, "options.metadata"],
		[{ quality: 101 }, "options.quality"],
		[{ quality: Number.NaN }, "options.quality"],
		[{ alphaQuality: -1 }, "options.alphaQuality"],
	])("refuses %o", async (options, text) => {
		await expectFailure(encode(photo(4, 4), { lossless: true, ...options }), "unsupported", text);
	});

	test("refuses an invalid image as corrupt", async () => {
		let broken = { width: 2, height: 2, data: new Uint8ClampedArray(3) };
		await expectFailure(encode(broken, { lossless: true }), "corrupt", "Image data");
	});
});
