/**
 * Tests for how image data reaches the platform's zlib streams: an embedded PNG's image data
 * and every piece-fed compressor go in few writes over 128 KiB, so the work costs few trips to
 * zlib's thread pool, with the bytes written unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { deflateSync, inflateSync } from "node:zlib";

import { afterEach, describe, expect, test, vi } from "vitest";

import platform from "#platform/zlib";

import type { DeflateOptions } from "./platform/types.js";

import { deflate, deflater } from "./objects.js";
import { embedPNG } from "./png.js";

/** A write no larger than this is small: each one costs zlib a trip to its thread pool. */
const SMALL_WRITE = 1 << 17;

/** `length` bytes of noise, which compresses to about its own size. */
function noise(length: number, seed = 7): Uint8Array {
	let bytes = new Uint8Array(length);
	let state = seed;
	for (let index = 0; index < length; index++) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		bytes[index] = state >>> 24;
	}
	return bytes;
}

/** A PNG chunk; `embedPNG` reads chunks without checking their CRC, so it is left zero. */
function chunk(type: string, data: Uint8Array): Uint8Array {
	let out = new Uint8Array(12 + data.length);
	new DataView(out.buffer).setUint32(0, data.length);
	for (let index = 0; index < 4; index++) out[4 + index] = type.charCodeAt(index);
	out.set(data, 8);
	return out;
}

/**
 * An 8-bit PNG of noise rows, all filter type 0, its image data split into `IDAT` chunks of
 * `size` bytes. Returns the file, its filtered rows and the compressed image data.
 */
function png(
	width: number,
	height: number,
	colorType: 2 | 6,
	size: number,
): { bytes: Uint8Array; rows: Uint8Array; data: Uint8Array } {
	let channels = colorType === 6 ? 4 : 3;
	let rowBytes = 1 + width * channels;
	let rows = noise(rowBytes * height);
	for (let row = 0; row < height; row++) rows[row * rowBytes] = 0;
	let data = new Uint8Array(deflateSync(rows));
	let header = new Uint8Array(13);
	let view = new DataView(header.buffer);
	view.setUint32(0, width);
	view.setUint32(4, height);
	header[8] = 8;
	header[9] = colorType;
	let parts: Uint8Array[] = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])];
	parts.push(chunk("IHDR", header));
	for (let offset = 0; offset < data.length; offset += size) {
		parts.push(chunk("IDAT", data.subarray(offset, offset + size)));
	}
	parts.push(chunk("IEND", new Uint8Array()));
	return { bytes: join(parts), rows, data };
}

/** Byte arrays joined in order. */
function join(parts: Uint8Array[]): Uint8Array {
	let out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
	let at = 0;
	for (let part of parts) {
		out.set(part, at);
		at += part.length;
	}
	return out;
}

/**
 * Wraps the platform's `kind` streams so each notes the size of every write, one list per
 * stream created, before passing it on to the real stream.
 */
function recordWrites(kind: "deflate" | "inflate"): number[][] {
	let streams: number[][] = [];
	let create = platform[kind].bind(platform);
	vi.spyOn(platform, kind).mockImplementation((options?: DeflateOptions) => {
		let stream = create(options);
		let sizes: number[] = [];
		streams.push(sizes);
		let inner = stream.writable.getWriter();
		let writable = new WritableStream<Uint8Array>({
			write(piece) {
				sizes.push(piece.byteLength);
				return inner.write(piece);
			},
			close: () => inner.close(),
			abort: (reason) => inner.abort(reason),
		});
		return { readable: stream.readable, writable };
	});
	return streams;
}

/** Every write but the last is large, and together they hold `total`. */
function expectLargeWrites(sizes: number[] | undefined, total: number): void {
	expect(sizes?.reduce((sum, size) => sum + size, 0)).toBe(total);
	for (let size of sizes?.slice(0, -1) ?? []) expect(size).toBeGreaterThan(SMALL_WRITE);
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("an embedded PNG's image data is inflated", () => {
	test("small IDAT chunks are joined into writes over 128 KiB", async () => {
		let { bytes, data } = png(600, 600, 2, 8192);
		let streams = recordWrites("inflate");
		let embedded = await embedPNG(bytes);
		let sizes = streams[0];
		expect(sizes?.length).toBeGreaterThan(1);
		expectLargeWrites(sizes, data.length);
		expect(embedded?.color.data).toEqual(data);
		expect(embedded?.mask).toBeNull();
	});

	test("one large IDAT is written in pieces of at most 256 KiB", async () => {
		let { bytes, data } = png(600, 600, 2, Infinity);
		let streams = recordWrites("inflate");
		let embedded = await embedPNG(bytes);
		let sizes = streams[0];
		expectLargeWrites(sizes, data.length);
		for (let size of sizes ?? []) expect(size).toBeLessThanOrEqual(2 * SMALL_WRITE);
		expect(embedded?.color.data).toEqual(data);
	});
});

describe("compressors fed in pieces", () => {
	test("a PNG's split color and alpha go in writes over 128 KiB", async () => {
		let width = 600;
		let height = 600;
		let { bytes, rows } = png(width, height, 6, 8192);
		let streams = recordWrites("deflate");
		let embedded = await embedPNG(bytes);
		let color = new Uint8Array((1 + width * 3) * height);
		let alpha = new Uint8Array((1 + width) * height);
		for (let row = 0, from = 0, toColor = 0, toAlpha = 0; row < height; row++) {
			color[toColor++] = rows[from] as number;
			alpha[toAlpha++] = rows[from++] as number;
			for (let pixel = 0; pixel < width; pixel++) {
				color.set(rows.subarray(from, from + 3), toColor);
				alpha[toAlpha++] = rows[from + 3] as number;
				from += 4;
				toColor += 3;
			}
		}
		expect(streams).toHaveLength(2);
		expectLargeWrites(streams[0], color.length);
		expectLargeWrites(streams[1], alpha.length);
		expect(new Uint8Array(inflateSync(embedded?.color.data ?? new Uint8Array()))).toEqual(color);
		expect(new Uint8Array(inflateSync(embedded?.mask?.data ?? new Uint8Array()))).toEqual(alpha);
	});

	test("small pieces are joined into writes over 128 KiB", async () => {
		let input = noise(1 << 20);
		let streams = recordWrites("deflate");
		let compressor = deflater();
		for (let offset = 0; offset < input.length; offset += 32768) {
			await compressor.write(input.subarray(offset, offset + 32768));
		}
		let output = await compressor.finish();
		let sizes = streams[0];
		expect(sizes?.length).toBeGreaterThan(1);
		expectLargeWrites(sizes, input.length);
		expect(new Uint8Array(inflateSync(output))).toEqual(input);
	});

	test("data under 256 KiB in total goes in one write, and empty input still compresses", async () => {
		let input = noise(4096);
		let streams = recordWrites("deflate");
		let [small, empty] = await Promise.all([deflate(input), deflate(new Uint8Array())]);
		expect(streams[0]).toEqual([4096]);
		expect(new Uint8Array(inflateSync(small))).toEqual(input);
		expect(inflateSync(empty).length).toBe(0);
	});
});
