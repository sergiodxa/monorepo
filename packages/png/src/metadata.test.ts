/**
 * Tests for PNG metadata: `iCCP`, `eXIf` and XMP `iTXt` read into the decode's header, a
 * malformed chunk left out, and `encode` copying the profile and GPS-free Exif only when asked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { decoded, ImageError } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { writeChunk } from "./chunks.js";
import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { deflate } from "./zlib.js";

/** A small opaque gradient with more than 256 colors, so it is written as truecolor. */
function picture(): Image {
	let data = new Uint8ClampedArray(32 * 16 * 4);
	for (let index = 0; index < 32 * 16; index++)
		data.set([index & 0xff, index >> 4, 9, 255], index * 4);
	return { width: 32, height: 16, data };
}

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

/** `png` with `chunks` inserted right after its `IHDR`. */
function withChunks(png: Uint8Array, chunks: Uint8Array[]): Uint8Array {
	let at = 8 + 8 + 13 + 4;
	let inserted = chunks.reduce((total, chunk) => total + chunk.length, 0);
	let result = new Uint8Array(png.length + inserted);
	result.set(png.subarray(0, at));
	let offset = at;
	for (let chunk of chunks) {
		result.set(chunk, offset);
		offset += chunk.length;
	}
	result.set(png.subarray(at), offset);
	return result;
}

/** Latin-1 bytes of `text`. */
function latin1(text: string): number[] {
	return Array.from(new TextEncoder().encode(text));
}

describe("PNG metadata", () => {
	test("encode keeps the profile and GPS-free Exif that decode reads back", async () => {
		let icc = rgbProfile(3000);
		let source = decoded(picture(), { metadata: { icc, exif: exifWithGPS() } });
		let bytes = unwrap(await encode(source, { metadata: "keep" }).bytes());
		let info = unwrap(await decode(bytes).info());
		expect(info.metadata?.icc).toEqual(icc);
		expect(info.orientation).toBe(8);
		expect(info.metadata?.exif?.includes(0x77)).toBe(false);
	});

	test("encode writes no metadata by default", async () => {
		let source = decoded(picture(), { metadata: { icc: rgbProfile(200), exif: exifWithGPS() } });
		let info = unwrap(await decode(unwrap(await encode(source).bytes())).info());
		expect(info.metadata).toBeUndefined();
		expect(info.orientation).toBeUndefined();
	});

	test("encode refuses an unknown metadata option", async () => {
		// @ts-expect-error -- an invalid option a JavaScript caller could pass
		let result = await encode(picture(), { metadata: "all" }).bytes();
		expect(isFailure(result) && result.error).toBeInstanceOf(ImageError);
		expect(isFailure(result) && result.error.code).toBe("unsupported");
	});

	test("decode reads XMP from iTXt, compressed or not", async () => {
		let png = unwrap(await encode(picture()).bytes());
		let xmp = '<x:xmpmeta xmlns:x="adobe:ns:meta/"/>';
		let plain = writeChunk(
			"iTXt",
			Uint8Array.from([...latin1("XML:com.adobe.xmp"), 0, 0, 0, 0, 0, ...latin1(xmp)]),
		);
		let info = unwrap(await decode(withChunks(png, [plain])).info());
		expect(new TextDecoder().decode(info.metadata?.xmp)).toBe(xmp);
		let packed = await deflate(new TextEncoder().encode(xmp));
		let compressed = writeChunk(
			"iTXt",
			Uint8Array.from([...latin1("XML:com.adobe.xmp"), 0, 1, 0, 0, 0, ...packed]),
		);
		let read = unwrap(await decode(withChunks(png, [compressed])).info());
		expect(new TextDecoder().decode(read.metadata?.xmp)).toBe(xmp);
	});

	test("decode leaves out a profile that does not inflate and Exif that is not TIFF", async () => {
		let png = unwrap(await encode(picture()).bytes());
		let bytes = withChunks(png, [
			writeChunk("iCCP", Uint8Array.from([...latin1("icc"), 0, 0, 1, 2, 3])),
			writeChunk("eXIf", Uint8Array.from([1, 2, 3, 4])),
		]);
		let decoding = decode(bytes);
		expect(unwrap(await decoding.info()).metadata).toBeUndefined();
		expect(unwrap(await decoding.image()).data).toEqual(picture().data);
	});
});
