/**
 * Tests for `encode`: what reaches the file (color type, `tEXt`, filter choices), that every
 * image survives a round trip through `decode` byte for byte, and that an image or option it
 * refuses fails its readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { EncodedImage, ImageError } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { inflate } from "./zlib.js";

/** An image whose pixel bytes follow `pixel(x, y)`, which returns `[r, g, b, a]`. */
function image(width: number, height: number, pixel: (x: number, y: number) => number[]) {
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) data.set(pixel(x, y), (y * width + x) * 4);
	}
	return { width, height, data };
}

/** Every chunk of a file, by type, in file order. */
function chunks(bytes: Uint8Array): { type: string; data: Uint8Array }[] {
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let found = [];
	for (let offset = 8; offset < bytes.length;) {
		let length = view.getUint32(offset);
		let type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
		found.push({ type, data: bytes.subarray(offset + 8, offset + 8 + length) });
		offset += 12 + length;
	}
	return found;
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
	expect(result.error).toMatchObject({ format: "png", code });
	expect(result.error.message).toContain(text);
	await expect(drain(encoded.stream())).rejects.toBe(result.error);
}

/** Every chunk of `stream`, read to the end. */
async function drain(stream: ReadableStream<Uint8Array>): Promise<Uint8Array[]> {
	let chunks: Uint8Array[] = [];
	for await (let chunk of stream) chunks.push(chunk);
	return chunks;
}

/** The file `encode` wrote, failing the test on an encode error. */
async function file(encoded: EncodedImage): Promise<Uint8Array> {
	return unwrap(await encoded.bytes(), (error) => {
		throw error;
	});
}

/** The decoded image, failing the test on a decode error. */
async function roundTrip(bytes: Uint8Array) {
	return unwrap(await decode(bytes).image(), (error) => {
		throw error;
	});
}

describe("encode", () => {
	test("an image with transparency round-trips as RGBA", async () => {
		let source = image(7, 5, (x, y) => [x * 30, y * 50, (x * y) % 256, (x + y) * 20]);
		let bytes = await file(encode(source, { palette: false }));
		expect(bytes[25]).toBe(6);
		let decoded = await roundTrip(bytes);
		expect(decoded).toEqual(source);
	});

	test("an opaque image is written as RGB and reads back opaque", async () => {
		let source = image(4, 3, (x, y) => [x * 60, y * 80, 200, 255]);
		let bytes = await file(encode(source, { palette: false }));
		expect(bytes[24]).toBe(8);
		expect(bytes[25]).toBe(2);
		expect(await roundTrip(bytes)).toEqual(source);
	});

	test("alpha: keep writes RGBA for an opaque image", async () => {
		let source = image(2, 2, () => [1, 2, 3, 255]);
		let bytes = await file(encode(source, { alpha: "keep" }));
		expect(bytes[25]).toBe(6);
		expect(await roundTrip(bytes)).toEqual(source);
	});

	test("writes the file's chunks in order, ending with IEND", async () => {
		let bytes = await file(
			encode(
				image(1, 1, () => [0, 0, 0, 255]),
				{ text: { Software: "sdxc" }, palette: false },
			),
		);
		expect(chunks(bytes).map((chunk) => chunk.type)).toEqual(["IHDR", "tEXt", "IDAT", "IEND"]);
		let text = chunks(bytes).find((chunk) => chunk.type === "tEXt");
		expect(new TextDecoder("latin1").decode(text?.data)).toBe("Software\0sdxc");
	});

	test("picks a filter per scanline that the decoder reverses", async () => {
		let source = image(64, 32, (x, y) => [x * 4, y * 8, (x * y) & 0xff, 255]);
		let bytes = await file(encode(source));
		let idat = chunks(bytes).filter((chunk) => chunk.type === "IDAT");
		let raw = await inflate(Uint8Array.from(idat.flatMap((chunk) => [...chunk.data])));
		let filters = Array.from({ length: 32 }, (_, y) => raw[y * (64 * 3 + 1)]);
		expect(filters.every((type) => type !== undefined && type < 5)).toBe(true);
		expect(filters.some((type) => type !== 0)).toBe(true);
		expect(await roundTrip(bytes)).toEqual(source);
	});

	test("splits large compressed data across several IDAT chunks", async () => {
		let seed = 1;
		let noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 16) & 0xff;
		let source = image(256, 256, () => [noise(), noise(), noise(), noise()]);
		let bytes = await file(encode(source));
		expect(chunks(bytes).filter((chunk) => chunk.type === "IDAT").length).toBeGreaterThan(1);
		expect(await roundTrip(bytes)).toEqual(source);
	});

	test.each([
		["data", { width: 2, height: 2, data: new Uint8ClampedArray(15) }],
		["width", { width: 0, height: 1, data: new Uint8ClampedArray(0) }],
		["width", { width: 1.5, height: 2, data: new Uint8ClampedArray(12) }],
	])("fails the readers for an image with an invalid %s", async (field, source) => {
		await expectFailure(encode(source), "corrupt", field);
	});

	test.each([
		[{ " Lead": "x" }, '" Lead"'],
		[{ "": "x" }, '""'],
		[{ ["k".repeat(80)]: "x" }, "k".repeat(80)],
		[{ Title: "snow ☃" }, '"Title"'],
		[{ Comment: "one\0two" }, '"Comment"'],
	])("fails the readers for a tEXt entry PNG cannot record: %o", async (text, named) => {
		let source = image(1, 1, () => [0, 0, 0, 255]);
		await expectFailure(encode(source, { text }), "unsupported", "options.text");
		await expectFailure(encode(source, { text }), "unsupported", named);
	});

	test("fails the readers for an unknown alpha option", async () => {
		let source = image(1, 1, () => [0, 0, 0, 255]);
		let alpha = "drop" as unknown as "auto";
		await expectFailure(encode(source, { alpha }), "unsupported", "options.alpha");
	});

	test("blob() is typed image/png", async () => {
		let blob = unwrap(await encode(image(1, 1, () => [0, 0, 0, 255])).blob());
		expect(blob.type).toBe("image/png");
		expect(blob.size).toBeGreaterThan(0);
	});
});
