/**
 * Tests for the image paths beyond JPEG pass-through: PNGs embedded through PNG predictors
 * without decoding, every layout that falls back to decoding, lossy WebP re-encoded as JPEG,
 * lossless WebP, and pixels handed over as a `DecodedImage`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";

import type { DecodedImage } from "@sdxc/image";

import { ImageError, decoded } from "@sdxc/image";
import { decode as decodeJPEG } from "@sdxc/jpeg/decode";
import { isFailure, unwrap } from "@sdxc/result";
import { decode as decodeWebP } from "@sdxc/webp/decode";
import { probe as probeWebP } from "@sdxc/webp/probe";
import { describe, expect, test } from "vitest";

import type { InspectedFile, InspectedObject } from "./inspect.js";

import { inspect, paeth, samples } from "./inspect.js";
import { PDF } from "./pdf.js";
import { isLossyWebP } from "./prepare.js";

/** CRC-32 lookup table for PNG chunk checksums. */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});

/** The CRC-32 a PNG chunk ends with, over its type and data. */
function crc32(bytes: Uint8Array): number {
	let c = 0xffffffff;
	for (let byte of bytes) c = (CRC_TABLE[(c ^ byte) & 0xff] as number) ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

/** One PNG chunk: length, type, data and CRC. */
function chunk(type: string, data: Uint8Array): Uint8Array {
	let out = new Uint8Array(12 + data.length);
	let view = new DataView(out.buffer);
	view.setUint32(0, data.length);
	out.set(new TextEncoder().encode(type), 4);
	out.set(data, 8);
	view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
	return out;
}

/** What {@link pngFile} writes. */
interface PNGSpec {
	width: number;
	height: number;
	colorType: number;
	bitDepth: number;
	/** Unfiltered samples, row after row, packed as the bit depth packs them. */
	samples: number[];
	/** The filter type of each row, cycling; every row uses filter 0 by default. */
	filters?: number[];
	palette?: number[];
	transparency?: number[];
	interlace?: boolean;
	/** Splits the image data across this many `IDAT` chunks. */
	chunks?: number;
}

/** Applies PNG filter `type` to one row of bytes against the row above. */
function filterRow(type: number, row: number[], above: number[], bpp: number): number[] {
	return row.map((value, index) => {
		let left = index >= bpp ? (row[index - bpp] ?? 0) : 0;
		let up = above[index] ?? 0;
		let upLeft = index >= bpp ? (above[index - bpp] ?? 0) : 0;
		let predicted = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][type] ?? 0;
		return (value - predicted) & 0xff;
	});
}

/** A PNG file built by hand, so tests control filters, depth, palette and chunks. */
function pngFile(spec: PNGSpec): Uint8Array {
	let channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[spec.colorType] ?? 1;
	let rowBytes = Math.ceil((spec.width * channels * spec.bitDepth) / 8);
	let bpp = Math.max(1, (channels * spec.bitDepth) / 8);
	let raw: number[] = [];
	let above: number[] = Array.from({ length: rowBytes }, () => 0);
	for (let row = 0; row < spec.height; row++) {
		let line = spec.samples.slice(row * rowBytes, (row + 1) * rowBytes);
		let type = spec.filters?.[row % spec.filters.length] ?? 0;
		raw.push(type, ...filterRow(type, line, above, bpp));
		above = line;
	}
	let header = new Uint8Array(13);
	let view = new DataView(header.buffer);
	view.setUint32(0, spec.width);
	view.setUint32(4, spec.height);
	header.set([spec.bitDepth, spec.colorType, 0, 0, spec.interlace ? 1 : 0], 8);
	let data = new Uint8Array(deflateSync(new Uint8Array(raw)));
	let parts = [
		new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk("IHDR", header),
	];
	if (spec.palette) parts.push(chunk("PLTE", new Uint8Array(spec.palette)));
	if (spec.transparency) parts.push(chunk("tRNS", new Uint8Array(spec.transparency)));
	let count = spec.chunks ?? 1;
	let size = Math.ceil(data.length / count);
	for (let at = 0; at < data.length; at += size)
		parts.push(chunk("IDAT", data.subarray(at, at + size)));
	parts.push(chunk("IEND", new Uint8Array()));
	let out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
	let offset = 0;
	for (let part of parts) {
		out.set(part, offset);
		offset += part.length;
	}
	return out;
}

/** Deterministic pseudo-random bytes. */
function noise(length: number, seed: number): number[] {
	let state = seed;
	return Array.from({ length }, () => {
		state = (state * 16807) % 2147483647;
		return state & 0xff;
	});
}

/** The image XObjects of a written file, masks included. */
function images(file: InspectedFile): InspectedObject[] {
	return [...file.objects.values()].filter((object) => object.head.includes("/Subtype /Image"));
}

/** The drawn image's XObject and its soft mask, if any. */
function parts(file: InspectedFile): { color: InspectedObject; mask: InspectedObject | null } {
	let all = images(file);
	let color = all.find(
		(object) => !all.some((other) => other.head.includes(`/SMask ${object.id} 0 R`)),
	);
	if (!color) throw new Error("no image");
	let ref = /\/SMask (\d+) 0 R/.exec(color.head)?.[1];
	return { color, mask: ref === undefined ? null : (file.objects.get(Number(ref)) ?? null) };
}

/** Draws `source` on one page and answers the inspected file. */
async function drawn(source: Uint8Array | DecodedImage, quality?: number): Promise<InspectedFile> {
	let pdf = new PDF();
	let image = unwrap(await pdf.image(source, { quality }));
	pdf.page().image(image, { x: 0, y: 0, width: 100 });
	let file = inspect(await pdf.bytes());
	expect(file.xrefValid).toBe(true);
	return file;
}

/** A WebP fixture of `@sdxc/webp`, with its reference pixels when there are some. */
function webpFixture(name: string): {
	bytes: Uint8Array;
	rgba: Uint8Array;
	width: number;
	height: number;
} {
	let directory = join(import.meta.dirname, "../../webp/src/fixtures");
	let bytes = new Uint8Array(readFileSync(join(directory, `${name}.webp`)));
	let { width, height } = unwrap(probeWebP(bytes));
	return {
		bytes,
		rgba: new Uint8Array(readFileSync(join(directory, `${name}.rgba`))),
		width,
		height,
	};
}

/** Every `step`-th channel of RGBA, starting at `offset`. */
function channel(rgba: ArrayLike<number>, offset: number, step = 4): number[] {
	let out: number[] = [];
	for (let index = offset; index < rgba.length; index += step) out.push(rgba[index] ?? 0);
	return out;
}

/** RGBA without its alpha. */
function rgb(rgba: ArrayLike<number>): number[] {
	let out: number[] = [];
	for (let index = 0; index < rgba.length; index += 4)
		out.push(rgba[index] ?? 0, rgba[index + 1] ?? 0, rgba[index + 2] ?? 0);
	return out;
}

describe("PNG through predictors", () => {
	test("embeds an opaque RGB file's image data unchanged, across several IDAT chunks", async () => {
		let pixels = noise(5 * 4 * 3, 3);
		let bytes = pngFile({
			width: 5,
			height: 4,
			colorType: 2,
			bitDepth: 8,
			samples: pixels,
			filters: [1, 2, 3, 4],
			chunks: 3,
		});
		let file = await drawn(bytes);
		let { color, mask } = parts(file);
		expect(mask).toBeNull();
		expect(color.head).toContain("/ColorSpace /DeviceRGB /BitsPerComponent 8");
		expect(color.head).toContain(
			"/DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns 5 >>",
		);
		expect([...inflateSync(color.stream ?? new Uint8Array())].length).toBe(4 * (1 + 15));
		expect(await samples(color)).toEqual(pixels);
	});

	test("splits RGBA under every filter type into color and a mask that read back exactly", async () => {
		let pixels = noise(7 * 6 * 4, 5);
		let bytes = pngFile({
			width: 7,
			height: 6,
			colorType: 6,
			bitDepth: 8,
			samples: pixels,
			filters: [0, 1, 2, 3, 4],
		});
		let { color, mask } = parts(await drawn(bytes));
		expect(color.head).toContain(
			"/DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns 7 >>",
		);
		expect(mask?.head).toContain("/ColorSpace /DeviceGray /BitsPerComponent 8");
		expect(mask?.head).toContain(
			"/DecodeParms << /Predictor 15 /Colors 1 /BitsPerComponent 8 /Columns 7 >>",
		);
		expect(await samples(color)).toEqual(rgb(pixels));
		expect(await samples(mask)).toEqual(channel(pixels, 3));
	});

	test("splits 16-bit RGBA and gray-alpha, keeping 16 bits per component", async () => {
		let wide = noise(3 * 3 * 8, 7);
		let { color, mask } = parts(
			await drawn(
				pngFile({
					width: 3,
					height: 3,
					colorType: 6,
					bitDepth: 16,
					samples: wide,
					filters: [4, 3, 1],
				}),
			),
		);
		expect(color.head).toContain("/BitsPerComponent 16");
		expect(await samples(color)).toEqual(wide.filter((_, index) => index % 8 < 6));
		expect(await samples(mask)).toEqual(wide.filter((_, index) => index % 8 >= 6));

		let grayAlpha = noise(4 * 2 * 2, 9);
		let pair = parts(
			await drawn(
				pngFile({
					width: 4,
					height: 2,
					colorType: 4,
					bitDepth: 8,
					samples: grayAlpha,
					filters: [2, 4],
				}),
			),
		);
		expect(pair.color.head).toContain("/ColorSpace /DeviceGray");
		expect(await samples(pair.color)).toEqual(channel(grayAlpha, 0, 2));
		expect(await samples(pair.mask)).toEqual(channel(grayAlpha, 1, 2));
	});

	test("leaves out the mask when every alpha sample is opaque", async () => {
		let pixels = noise(6 * 5 * 4, 11).map((value, index) => (index % 4 === 3 ? 255 : value));
		let { color, mask } = parts(
			await drawn(
				pngFile({
					width: 6,
					height: 5,
					colorType: 6,
					bitDepth: 8,
					samples: pixels,
					filters: [4, 1, 3, 2, 0],
				}),
			),
		);
		expect(mask).toBeNull();
		expect(await samples(color)).toEqual(rgb(pixels));
	});

	test("writes a palette file as Indexed with its palette, and 1-bit gray as is", async () => {
		let palette = [255, 0, 0, 0, 255, 0, 0, 0, 255];
		let indexed = parts(
			await drawn(
				pngFile({
					width: 4,
					height: 2,
					colorType: 3,
					bitDepth: 2,
					samples: [0b00011000, 0b10010000],
					palette,
				}),
			),
		);
		expect(indexed.color.head).toContain(
			"/ColorSpace [/Indexed /DeviceRGB 2 <FF000000FF000000FF>]",
		);
		expect(indexed.color.head).toContain("/BitsPerComponent 2");
		expect(await samples(indexed.color)).toEqual([0b00011000, 0b10010000]);

		let gray = parts(
			await drawn(
				pngFile({
					width: 9,
					height: 2,
					colorType: 0,
					bitDepth: 1,
					samples: [0xaa, 0x80, 0x55, 0x00],
					filters: [1, 2],
				}),
			),
		);
		expect(gray.color.head).toContain("/ColorSpace /DeviceGray /BitsPerComponent 1");
		expect(await samples(gray.color)).toEqual([0xaa, 0x80, 0x55, 0x00]);
	});

	test("decodes files whose transparency or interlacing predictors cannot carry", async () => {
		let trns = pngFile({
			width: 2,
			height: 1,
			colorType: 2,
			bitDepth: 8,
			samples: [1, 2, 3, 9, 9, 9],
			transparency: [0, 1, 0, 2, 0, 3],
		});
		let { color, mask } = parts(await drawn(trns));
		expect(color.head).not.toContain("/DecodeParms");
		expect(await samples(color)).toEqual([1, 2, 3, 9, 9, 9]);
		expect(await samples(mask)).toEqual([0, 255]);

		let interlaced = pngFile({
			width: 1,
			height: 1,
			colorType: 2,
			bitDepth: 8,
			samples: [4, 5, 6],
			interlace: true,
		});
		let flat = parts(await drawn(interlaced));
		expect(flat.color.head).not.toContain("/DecodeParms");
		expect(await samples(flat.color)).toEqual([4, 5, 6]);
	});

	test("reports image data that does not inflate to its rows as invalid, from the decoder", async () => {
		let good = pngFile({ width: 4, height: 4, colorType: 2, bitDepth: 8, samples: noise(48, 13) });
		let tall = pngFile({ width: 4, height: 5, colorType: 2, bitDepth: 8, samples: noise(60, 13) });
		let spliced = new Uint8Array(good);
		spliced.set(tall.subarray(8, 8 + 25), 8);
		for (let bytes of [
			spliced,
			(() => {
				let broken = new Uint8Array(good);
				broken[45] = (broken[45] ?? 0) ^ 0xff;
				broken[46] = (broken[46] ?? 0) ^ 0xff;
				return broken;
			})(),
		]) {
			let result = await new PDF().image(bytes);
			expect(isFailure(result) && result.error.code).toBe("invalid-image");
			expect(isFailure(result) && result.error.cause).toBeInstanceOf(ImageError);
		}
	});
});

describe("WebP", () => {
	test("recognizes the lossy bitstream in simple and extended files", () => {
		expect(isLossyWebP(webpFixture("lossy-simple").bytes)).toBe(true);
		expect(isLossyWebP(webpFixture("lossy-alpha").bytes)).toBe(true);
		expect(isLossyWebP(webpFixture("lossless-alpha").bytes)).toBe(false);
		expect(isLossyWebP(webpFixture("lossless-z9").bytes)).toBe(false);
	});

	test("writes a lossy file as a JPEG close to the decoded pixels, with no mask when opaque", async () => {
		let { bytes, rgba, width, height } = webpFixture("lossy-simple");
		let { color, mask } = parts(await drawn(bytes));
		expect(mask).toBeNull();
		expect(color.head).toContain(`/Width ${width} /Height ${height}`);
		expect(color.head).toContain("/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode");
		let jpeg = unwrap(await decodeJPEG(color.stream ?? new Uint8Array()).image());
		let differences = [...jpeg.data].map((value, index) => Math.abs(value - (rgba[index] ?? 0)));
		expect(differences.reduce((sum, value) => sum + value, 0) / differences.length).toBeLessThan(4);
	});

	test("writes a lossy file with alpha as a JPEG of its own colors plus the exact alpha as a mask", async () => {
		let { bytes, rgba } = webpFixture("lossy-alpha");
		let { color, mask } = parts(await drawn(bytes));
		expect(color.head).toContain("/Filter /DCTDecode");
		expect(mask?.head).toContain(
			"/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode",
		);
		expect(await samples(mask)).toEqual(channel(rgba, 3));
		let jpeg = unwrap(await decodeJPEG(color.stream ?? new Uint8Array()).image());
		let opaque = [...jpeg.data].filter((_, index) => index % 4 !== 3);
		let reference = rgb(rgba);
		let error = opaque.reduce(
			(sum, value, index) => sum + Math.abs(value - (reference[index] ?? 0)),
			0,
		);
		expect(error / opaque.length).toBeLessThan(6);
	});

	test("writes the JPEG at the quality asked for", async () => {
		let { bytes } = webpFixture("lossy-strong");
		let low = parts(await drawn(bytes, 20)).color.stream?.length ?? 0;
		let high = parts(await drawn(bytes, 98)).color.stream?.length ?? 0;
		expect(low).toBeLessThan(high);
	});

	test("writes a lossless file without loss, its alpha as a mask", async () => {
		let { bytes, rgba } = webpFixture("lossless-alpha");
		let { color, mask } = parts(await drawn(bytes));
		expect(color.head).toContain("/Filter /FlateDecode");
		expect(await samples(color)).toEqual(rgb(rgba));
		expect(await samples(mask)).toEqual(channel(rgba, 3));

		let opaque = webpFixture("lossless-z9");
		let plain = parts(await drawn(opaque.bytes));
		expect(plain.mask).toBeNull();
		expect(await samples(plain.color)).toEqual(rgb(opaque.rgba));
	});

	test("reports a truncated file as an invalid WebP", async () => {
		let { bytes } = webpFixture("lossy-simple");
		let result = await new PDF().image(bytes.subarray(0, bytes.length - 40));
		expect(isFailure(result) && result.error.code).toBe("invalid-image");
		expect(isFailure(result) && result.error.message).toMatch(/^The WEBP cannot be read: /);
		expect(isFailure(result) && result.error.cause).toBeInstanceOf(ImageError);
	});

	test("refuses a quality outside 1 to 100", async () => {
		for (let quality of [0, 101, Number.NaN]) {
			let result = await new PDF().image(webpFixture("lossy-simple").bytes, { quality });
			expect(isFailure(result) && result.error.code).toBe("invalid-option");
		}
	});
});

describe("DecodedImage", () => {
	test("writes decoded pixels without loss and decodes them once for several documents", async () => {
		let { bytes, rgba } = webpFixture("lossless-alpha");
		let decoding = decodeWebP(bytes);
		for (let round = 0; round < 2; round++) {
			let { color, mask } = parts(await drawn(decoding));
			expect(await samples(color)).toEqual(rgb(rgba));
			expect(await samples(mask)).toEqual(channel(rgba, 3));
		}
	});

	test("writes decoded pixels as a JPEG when a quality is set, leaving the caller's pixels alone", async () => {
		let data = new Uint8ClampedArray(noise(8 * 8 * 4, 17));
		let copy = new Uint8ClampedArray(data);
		let { color, mask } = parts(await drawn(decoded({ width: 8, height: 8, data }), 80));
		expect(color.head).toContain("/Filter /DCTDecode");
		expect(await samples(mask)).toEqual(channel(copy, 3));
		expect(data).toEqual(copy);
	});

	test("reads pixels from an unaligned view byte by byte", async () => {
		let buffer = new Uint8ClampedArray(1 + 3 * 2 * 4);
		let data = buffer.subarray(1);
		data.set([
			10, 20, 30, 255, 40, 50, 60, 128, 70, 70, 70, 255, 1, 2, 3, 0, 5, 5, 5, 255, 9, 8, 7, 255,
		]);
		let { color, mask } = parts(await drawn(decoded({ width: 3, height: 2, data })));
		expect(await samples(color)).toEqual(rgb(data));
		expect(await samples(mask)).toEqual(channel(data, 3));
	});

	test("reports a failed decode with its error as cause", async () => {
		let result = await new PDF().image(decodeWebP(new Uint8Array([1, 2, 3])));
		expect(isFailure(result) && result.error.code).toBe("unsupported-image");
		expect(isFailure(result) && result.error.cause).toBeInstanceOf(ImageError);
	});
});

test("names and orders images by the call that read them, however their reads finish", async () => {
	let pdf = new PDF();
	let slow = pngFile({
		width: 64,
		height: 64,
		colorType: 6,
		bitDepth: 8,
		samples: noise(64 * 64 * 4, 19),
	});
	let fast = pngFile({ width: 1, height: 1, colorType: 2, bitDepth: 8, samples: [1, 2, 3] });
	let [first, second] = await Promise.all([pdf.image(slow), pdf.image(fast)]);
	expect(unwrap(first).resource).toBe("Im1");
	expect(unwrap(second).resource).toBe("Im2");
	let page = pdf.page();
	page.image(unwrap(second), { x: 0, y: 0, width: 1 });
	page.image(unwrap(first), { x: 0, y: 0, width: 1 });
	let file = inspect(await pdf.bytes());
	let widths = images(file).map((object) => /\/Width (\d+)/.exec(object.head)?.[1]);
	expect(widths).toEqual(["64", "64", "1"]);
});
