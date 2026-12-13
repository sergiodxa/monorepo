/**
 * Tests for decoding and encoding through the readers: streams of any chunk size give the
 * pixels a whole buffer does, baseline rows arrive as bands before the file ends, `info()`
 * reads the header first and resumes for pixels, an abort stops the work, and a baseline encode streams as it goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import type { Image, ImageBand } from "@sdxc/image";

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";
import { encode } from "./encode.js";

/** Reads a fixture as bytes. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
}

/** `bytes` as a stream of `size`-byte chunks, counting how many were pulled and cancelled. */
function chunked(
	bytes: Uint8Array,
	size: number,
): { stream: ReadableStream<Uint8Array>; pulled: () => number; cancelled: () => boolean } {
	let offset = 0;
	let pulls = 0;
	let cancelled = false;
	let stream = new ReadableStream<Uint8Array>(
		{
			pull(controller) {
				pulls += 1;
				if (offset >= bytes.length) return controller.close();
				controller.enqueue(bytes.slice(offset, offset + size));
				offset += size;
			},
			cancel() {
				cancelled = true;
			},
		},
		{ highWaterMark: 0 },
	);
	return { stream, pulled: () => pulls, cancelled: () => cancelled };
}

/** A gradient with noise and a sharp square, `width` × `height`, opaque. */
function picture(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 7;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			seed = (seed * 1103515245 + 12345) % 2 ** 31;
			let square = x > width / 3 && x < width / 2 && y > height / 3 && y < height / 2;
			let noise = seed % 24;
			let color = square ? [200, 30, 40] : [(x * 255) / width + noise, (y * 255) / height, 128];
			data.set([...color, 255], (y * width + x) * 4);
		}
	}
	return { width, height, data };
}

/** Every band a stream yields. */
async function readBands(stream: ReadableStream<ImageBand>): Promise<ImageBand[]> {
	let bands: ImageBand[] = [];
	let reader = stream.getReader();
	for (;;) {
		let next = await reader.read();
		if (next.done) return bands;
		bands.push({ ...next.value, data: next.value.data.slice() });
	}
}

describe("decode from a stream", () => {
	test.each([
		"baseline-420.jpg",
		"baseline-411.jpg",
		"grayscale.jpg",
		"cmyk.jpg",
		"progressive-420.jpg",
		"restart-rows.jpg",
		"restart-progressive.jpg",
	])("gives the same pixels for %s fed one byte at a time", async (name) => {
		let bytes = await fixture(name);
		let whole = unwrap(await decode(bytes).image());
		let streamed = unwrap(await decode(chunked(bytes, 1).stream, { budget: 0 }).image());
		expect([streamed.width, streamed.height]).toEqual([whole.width, whole.height]);
		expect(streamed.data).toEqual(whole.data);
	});

	test("emits a baseline file's rows as bands, top to bottom, before the input ends", async () => {
		let image = picture(96, 120);
		let bytes = unwrap(await encode(image, { quality: 90 }).bytes());
		let input = chunked(bytes, 64);
		let decoded = decode(input.stream, { budget: 0 });
		let reader = decoded.bands().getReader();
		let first = await reader.read();
		expect(first.done).toBe(false);
		expect(first.value?.y).toBe(0);
		expect(input.pulled() * 64).toBeLessThan(bytes.length);
		reader.releaseLock();
		let bands = await readBands(decoded.bands());
		let y = 0;
		for (let band of bands) {
			expect(band.y).toBe(y);
			expect(band.width).toBe(96);
			expect(band.data.length).toBe(96 * band.height * 4);
			y += band.height;
		}
		expect(y).toBe(120);
		let whole = unwrap(await decode(bytes).image());
		let joined = new Uint8ClampedArray(whole.data.length);
		for (let band of bands) joined.set(band.data, band.y * 96 * 4);
		expect(joined).toEqual(whole.data);
	});

	test("reads the header for info(), then the pixels once image() asks", async () => {
		let bytes = await fixture("progressive-444.jpg");
		let input = chunked(bytes, 128);
		let decoded = decode(input.stream);
		let info = unwrap(await decoded.info());
		expect(info).toEqual({ format: "jpeg", width: 35, height: 27, alpha: false });
		expect(input.pulled() * 128).toBeLessThan(bytes.length);
		let image = unwrap(await decoded.image());
		expect(image.data).toEqual(unwrap(await decode(bytes).image()).data);
		expect(input.cancelled()).toBe(false);
	});

	test("fails as truncated when the stream ends inside a scan", async () => {
		let bytes = (await fixture("baseline-420.jpg")).subarray(0, 700);
		let result = await decode(chunked(bytes, 50).stream).image();
		expect(isFailure(result) && result.error.code).toBe("truncated");
	});

	test("refuses a stream that is not a JPEG", async () => {
		let result = await decode(
			chunked(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]), 1).stream,
		).image();
		expect(isFailure(result) && result.error.code).toBe("format");
	});
});

describe("decode in time slices", () => {
	test("gives the same pixels whatever the budget", async () => {
		let bytes = unwrap(await encode(picture(200, 150), { progressive: true }).bytes());
		let sliced = unwrap(await decode(bytes, { budget: 0 }).image());
		let unbounded = unwrap(await decode(bytes, { budget: Infinity }).image());
		expect(sliced.data).toEqual(unbounded.data);
	});

	test("stops at the next row once the signal aborts, failing every reader", async () => {
		let bytes = unwrap(await encode(picture(320, 320), { quality: 90 }).bytes());
		let controller = new AbortController();
		let decoded = decode(chunked(bytes, 256).stream, { signal: controller.signal, budget: 0 });
		let reader = decoded.bands().getReader();
		let first = await reader.read();
		expect(first.value?.y).toBe(0);
		controller.abort(new Error("Gone"));
		let result = await decoded.image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
		await expect(reader.read()).rejects.toMatchObject({ code: "aborted" });
	});
});

describe("encode through the readers", () => {
	test("writes a baseline file with the standard tables while rows decode", async () => {
		let image = picture(160, 96);
		let source = decode(unwrap(await encode(image, { quality: 95 }).bytes()));
		let streamed = encode(source, { optimize: false, budget: 0 });
		let bytes = unwrap(await streamed.bytes());
		let decoded = unwrap(await decode(bytes).image());
		expect([decoded.width, decoded.height]).toEqual([160, 96]);
		let optimized = unwrap(await encode(image).bytes());
		expect(bytes.length).toBeGreaterThan(optimized.length);
	});

	test("streams a baseline file in several chunks that join into the file", async () => {
		let image = picture(640, 480);
		let encoded = encode(image, { optimize: false, budget: 0 });
		let chunks: Uint8Array[] = [];
		let reader = encoded.stream().getReader();
		for (let next = await reader.read(); !next.done; next = await reader.read()) {
			chunks.push(next.value);
		}
		expect(chunks.length).toBeGreaterThan(1);
		let joined = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
		let offset = 0;
		for (let chunk of chunks) {
			joined.set(chunk, offset);
			offset += chunk.length;
		}
		expect(joined).toEqual(unwrap(await encoded.bytes()));
		expect(unwrap(await decode(joined).image()).width).toBe(640);
	});

	test("gives the same bytes whatever the budget", async () => {
		let image = picture(200, 150);
		let sliced = unwrap(await encode(image, { budget: 0 }).bytes());
		let unbounded = unwrap(await encode(image, { budget: Infinity }).bytes());
		expect(sliced).toEqual(unbounded);
	});

	test("fails with aborted once the signal aborts", async () => {
		let controller = new AbortController();
		let encoded = encode(picture(320, 240), { signal: controller.signal, budget: 0 });
		let pending = encoded.bytes();
		controller.abort();
		let result = await pending;
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});
});
