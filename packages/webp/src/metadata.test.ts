/**
 * Tests for WebP metadata: `ICCP`, `EXIF` and `XMP ` read into the decode's header from a file
 * in memory, Exif and XMP added once a streamed file ends, and malformed Exif left out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { probe } from "./probe.js";

/** One RIFF chunk with its pad byte. */
function chunk(tag: string, data: Uint8Array): Uint8Array {
	let bytes = new Uint8Array(8 + data.length + (data.length & 1));
	let view = new DataView(bytes.buffer);
	bytes.set(new TextEncoder().encode(tag));
	view.setUint32(4, data.length, true);
	bytes.set(data, 8);
	return bytes;
}

/** A RIFF WebP file around `chunks`. */
function riff(chunks: Uint8Array[]): Uint8Array {
	let size = 4 + chunks.reduce((total, part) => total + part.length, 0);
	let bytes = new Uint8Array(8 + size);
	let view = new DataView(bytes.buffer);
	bytes.set([0x52, 0x49, 0x46, 0x46]);
	view.setUint32(4, size, true);
	bytes.set([0x57, 0x45, 0x42, 0x50], 8);
	let offset = 12;
	for (let part of chunks) {
		bytes.set(part, offset);
		offset += part.length;
	}
	return bytes;
}

/** A `VP8X` payload for a `width` × `height` canvas with `flags`. */
function vp8x(flags: number, width: number, height: number): Uint8Array {
	let data = new Uint8Array(10);
	data[0] = flags;
	data.set([(width - 1) & 0xff, ((width - 1) >> 8) & 0xff, (width - 1) >> 16], 4);
	data.set([(height - 1) & 0xff, ((height - 1) >> 8) & 0xff, (height - 1) >> 16], 7);
	return data;
}

/** A little-endian TIFF block holding orientation `value`, behind an `Exif\0\0` prefix. */
function exif(value: number): Uint8Array {
	return Uint8Array.from([
		0x45,
		0x78,
		0x69,
		0x66,
		0,
		0,
		0x49,
		0x49,
		42,
		0,
		8,
		0,
		0,
		0,
		1,
		0,
		0x12,
		0x01,
		3,
		0,
		1,
		0,
		0,
		0,
		value,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
	]);
}

/** An extended file wrapping the lossless fixture with a profile, Exif and XMP. */
async function extended(): Promise<{ bytes: Uint8Array; icc: Uint8Array; xmp: Uint8Array }> {
	let simple = new Uint8Array(
		await readFile(new URL("./fixtures/lossless-z0.webp", import.meta.url)),
	);
	let { width, height } = unwrap(probe(simple));
	let bitstream = simple.subarray(12, 12 + 8 + new DataView(simple.buffer).getUint32(16, true));
	let icc = Uint8Array.from({ length: 301 }, (_, index) => index % 256);
	let xmp = new TextEncoder().encode('<x:xmpmeta xmlns:x="adobe:ns:meta/"/>');
	let bytes = riff([
		chunk("VP8X", vp8x(0x20 | 0x10 | 0x08 | 0x04, width, height)),
		chunk("ICCP", icc),
		bitstream,
		chunk("EXIF", exif(6)),
		chunk("XMP ", xmp),
	]);
	return { bytes, icc, xmp };
}

/** `bytes` as a stream of `size`-byte chunks. */
function streamOf(bytes: Uint8Array, size: number): ReadableStream<Uint8Array> {
	let offset = 0;
	return new ReadableStream({
		pull(controller) {
			if (offset >= bytes.length) return controller.close();
			controller.enqueue(bytes.slice(offset, offset + size));
			offset += size;
		},
	});
}

describe("WebP metadata", () => {
	test("reports the profile, Exif and XMP of a file in memory with the header", async () => {
		let { bytes, icc, xmp } = await extended();
		let info = unwrap(await decode(bytes).info());
		expect(info.metadata?.icc).toEqual(icc);
		expect(info.metadata?.xmp).toEqual(xmp);
		expect(info.metadata?.exif?.subarray(0, 2)).toEqual(Uint8Array.from([0x49, 0x49]));
		expect(info.orientation).toBe(6);
	});

	test("adds Exif and XMP that follow the image once a streamed file ends", async () => {
		let { bytes, icc, xmp } = await extended();
		let decoding = decode(streamOf(bytes, 64));
		let early = unwrap(await decoding.info());
		expect(early.metadata?.icc).toEqual(icc);
		unwrap(await decoding.image());
		let info = unwrap(await decoding.info());
		expect(info.metadata?.xmp).toEqual(xmp);
		expect(info.orientation).toBe(6);
		let whole = unwrap(await decode(bytes).image());
		expect(unwrap(await decoding.image()).data).toEqual(whole.data);
	});

	test("keeps Exif that follows the image when a streamed file is re-encoded", async () => {
		let { bytes } = await extended();
		let encoded = await encode(decode(streamOf(bytes, 64)), { metadata: "keep" }).bytes();
		let info = unwrap(await decode(unwrap(encoded)).info());
		expect(info.metadata?.exif?.subarray(0, 2)).toEqual(Uint8Array.from([0x49, 0x49]));
		expect(info.orientation).toBe(6);
	});

	test("leaves out an Exif chunk that is not TIFF", async () => {
		let { bytes } = await extended();
		let broken = bytes.slice();
		let tag = new TextDecoder("latin1").decode(broken).indexOf("EXIF");
		broken[tag + 8 + 6] = 0;
		let info = unwrap(await decode(broken).info());
		expect(info.metadata?.exif).toBeUndefined();
		expect(info.orientation).toBeUndefined();
	});
});
