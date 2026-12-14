/**
 * Tests for the `png` codec: `sniff` and `probe` against encoded files and the fixtures from
 * an independent encoder, the failure codes a broken header reports, and routing through
 * `@sdxc/image`'s `Images`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import type { EncodedImage } from "@sdxc/image";

import { Images } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { SIGNATURE, writeChunk } from "./chunks.js";
import { png } from "./codec.js";
import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { probe } from "./probe.js";
import { sniff } from "./sniff.js";

/** A `width`×`height` image filled with one `[r, g, b, a]` pixel. */
function filled(width: number, height: number, pixel: number[]) {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let index = 0; index < data.length; index += 4) data.set(pixel, index);
	return { width, height, data };
}

/** The file `encode` wrote, failing the test on an encode error. */
async function file(encoded: EncodedImage): Promise<Uint8Array> {
	return unwrap(await encoded.bytes(), (error) => {
		throw error;
	});
}

/** A fixture under `fixtures/`, written by an independent encoder. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`fixtures/${name}`, import.meta.url)));
}

/** The failure code `probe` reports for `bytes`. */
function code(bytes: Uint8Array): string | undefined {
	let result = probe(bytes);
	return isFailure(result) ? result.error.code : undefined;
}

describe("sniff", () => {
	test("claims bytes that start with the PNG signature", async () => {
		expect(sniff(await file(encode(filled(1, 1, [0, 0, 0, 255]))))).toBe(true);
		expect(sniff(SIGNATURE)).toBe(true);
	});

	test("refuses other formats and bytes shorter than the signature", () => {
		expect(sniff(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0))).toBe(false);
		expect(sniff(SIGNATURE.subarray(0, 7))).toBe(false);
		expect(sniff(new Uint8Array(0))).toBe(false);
	});
});

describe("probe", () => {
	test("reads the size of an opaque image as no alpha", async () => {
		let bytes = await file(encode(filled(3, 2, [10, 20, 30, 255])));
		expect(unwrap(probe(bytes))).toEqual({ format: "png", width: 3, height: 2, alpha: false });
	});

	test("an RGBA color type declares alpha", async () => {
		let bytes = await file(encode(filled(2, 5, [10, 20, 30, 255]), { alpha: "keep" }));
		expect(unwrap(probe(bytes)).alpha).toBe(true);
	});

	test("a tRNS chunk declares alpha on a palette image", async () => {
		expect(unwrap(probe(await fixture("palette-4bit-trns.png"))).alpha).toBe(true);
		expect(unwrap(probe(await fixture("gray-16bit.png"))).alpha).toBe(false);
	});

	test("a tRNS chunk too long for the palette declares no alpha", async () => {
		let header = new Uint8Array(13);
		new DataView(header.buffer).setUint32(0, 1);
		new DataView(header.buffer).setUint32(4, 1);
		header.set([8, 3, 0, 0, 0], 8);
		let bytes = Uint8Array.from([
			...SIGNATURE,
			...writeChunk("IHDR", header),
			...writeChunk("PLTE", Uint8Array.of(1, 2, 3)),
			...writeChunk("tRNS", Uint8Array.of(0, 0)),
			...writeChunk("IDAT", new Uint8Array(0)),
		]);
		expect(unwrap(probe(bytes)).alpha).toBe(false);
	});

	test("reads only up to the first IDAT", async () => {
		let bytes = await file(encode(filled(4, 4, [0, 0, 0, 128]), { palette: false }));
		let head = bytes.subarray(0, SIGNATURE.length + 25 + 8);
		expect(unwrap(probe(head)).width).toBe(4);
	});

	test("reports the size of an image too large to decode", () => {
		let header = new Uint8Array(13);
		new DataView(header.buffer).setUint32(0, 100_000);
		new DataView(header.buffer).setUint32(4, 100_000);
		header.set([8, 2, 0, 0, 0], 8);
		let bytes = Uint8Array.from([
			...SIGNATURE,
			...writeChunk("IHDR", header),
			...writeChunk("IDAT", new Uint8Array(0)),
		]);
		expect(unwrap(probe(bytes))).toMatchObject({ width: 100_000, height: 100_000 });
	});

	test("bytes that are not a PNG fail with the format code", () => {
		expect(code(new TextEncoder().encode("GIF89a, not a PNG"))).toBe("format");
	});

	test("a file that ends before its first IDAT is truncated", async () => {
		let bytes = await file(encode(filled(1, 1, [0, 0, 0, 255])));
		expect(code(SIGNATURE.subarray(0, 4))).toBe("truncated");
		expect(code(bytes.subarray(0, 20))).toBe("truncated");
		expect(code(bytes.subarray(0, SIGNATURE.length + 25))).toBe("truncated");
	});

	test("an IHDR whose CRC does not match still reports its size, as decode reads it", async () => {
		let bytes = await file(encode(filled(3, 2, [0, 0, 0, 255])));
		bytes[SIGNATURE.length + 24] = (bytes[SIGNATURE.length + 24] ?? 0) ^ 0xff;
		expect(unwrap(probe(bytes))).toMatchObject({ width: 3, height: 2 });
		expect(unwrap(await decode(bytes).info())).toMatchObject({ width: 3, height: 2 });
	});

	test("an IHDR with an impossible size is corrupt", async () => {
		let bytes = await file(encode(filled(1, 1, [0, 0, 0, 255])));
		bytes[SIGNATURE.length + 8] = (bytes[SIGNATURE.length + 8] ?? 0) ^ 0xff;
		expect(code(bytes)).toBe("corrupt");
	});
});

describe("png", () => {
	test("describes the format", () => {
		expect(png.format).toBe("png");
		expect(png.mimeType).toBe("image/png");
		expect(png.extensions).toEqual(["png"]);
	});

	test("round-trips an image through an Images registry", async () => {
		let image = filled(2, 2, [255, 0, 0, 128]);
		let images = new Images([png]);
		let bytes = await file(png.encode(image));
		expect(images.find(bytes)).toBe(png);
		expect(images.byMimeType("image/png")).toBe(png);
		expect(unwrap(images.probe(bytes)).alpha).toBe(true);
		expect([...unwrap(await images.decode(bytes).image()).data]).toEqual([...image.data]);
	});
});
