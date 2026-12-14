/**
 * Tests for how image data reaches the platform's zlib streams: an embedded PNG's image data
 * and every piece-fed compressor go in writes over 128 KiB, the size above which Bun runs the
 * work on its thread pool instead of the event loop, with the bytes written unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { spawnSync } from "node:child_process";
import { deflateSync, inflateSync } from "node:zlib";

import { afterEach, describe, expect, test, vi } from "vitest";

import { deflate, deflater } from "./objects.js";
import { embedPNG } from "./png.js";

/** The largest write Bun's zlib streams process on the calling thread. */
const SYNCHRONOUS_LIMIT = 1 << 17;

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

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
 * Replaces the global `kind` stream with one that notes the size of each write, one list per
 * stream created, before passing it on to the real stream.
 */
function recordWrites(kind: "CompressionStream" | "DecompressionStream"): number[][] {
	let streams: number[][] = [];
	let Native: typeof CompressionStream = globalThis[kind];
	/** A zlib stream whose writable side records each write's size. */
	class Recording extends Native {
		/** The writable side handed to callers, forwarding to the real stream. */
		readonly #writable: WritableStream<BufferSource>;

		/** Wraps the real stream's writable side for `format`. */
		constructor(format: CompressionFormat) {
			super(format);
			let sizes: number[] = [];
			streams.push(sizes);
			let inner = super.writable.getWriter();
			this.#writable = new WritableStream<BufferSource>({
				write(piece) {
					sizes.push(piece.byteLength);
					return inner.write(piece);
				},
				close: () => inner.close(),
				abort: (reason) => inner.abort(reason),
			});
		}

		/** The recording writable side. */
		override get writable(): WritableStream<BufferSource> {
			return this.#writable;
		}
	}
	vi.stubGlobal(kind, Recording);
	return streams;
}

/** Every write but the last is over Bun's synchronous limit, and together they hold `total`. */
function expectLargeWrites(sizes: number[] | undefined, total: number): void {
	expect(sizes?.reduce((sum, size) => sum + size, 0)).toBe(total);
	for (let size of sizes?.slice(0, -1) ?? []) expect(size).toBeGreaterThan(SYNCHRONOUS_LIMIT);
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("an embedded PNG's image data is inflated", () => {
	test("small IDAT chunks are joined into writes over 128 KiB", async () => {
		let { bytes, data } = png(600, 600, 2, 8192);
		let streams = recordWrites("DecompressionStream");
		let embedded = await embedPNG(bytes);
		let sizes = streams[0];
		expect(sizes?.length).toBeGreaterThan(1);
		expectLargeWrites(sizes, data.length);
		expect(embedded?.color.data).toEqual(data);
		expect(embedded?.mask).toBeNull();
	});

	test("one large IDAT is written in pieces of at most 256 KiB", async () => {
		let { bytes, data } = png(600, 600, 2, Infinity);
		let streams = recordWrites("DecompressionStream");
		let embedded = await embedPNG(bytes);
		let sizes = streams[0];
		expectLargeWrites(sizes, data.length);
		for (let size of sizes ?? []) expect(size).toBeLessThanOrEqual(2 * SYNCHRONOUS_LIMIT);
		expect(embedded?.color.data).toEqual(data);
	});
});

describe("compressors fed in pieces", () => {
	test("a PNG's split color and alpha go in writes over 128 KiB", async () => {
		let width = 600;
		let height = 600;
		let { bytes, rows } = png(width, height, 6, 8192);
		let streams = recordWrites("CompressionStream");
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
		let streams = recordWrites("CompressionStream");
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
		let streams = recordWrites("CompressionStream");
		let [small, empty] = await Promise.all([deflate(input), deflate(new Uint8Array())]);
		expect(streams[0]).toEqual([4096]);
		expect(new Uint8Array(inflateSync(small))).toEqual(input);
		expect(inflateSync(empty).length).toBe(0);
	});
});

describe("under Bun, whose zlib streams run small writes on the calling thread", () => {
	/**
	 * Records the writes Bun's own `DecompressionStream` and `CompressionStream` receive while
	 * embedding a 600×600 RGBA noise PNG stored in 8 KiB `IDAT` chunks.
	 */
	const SCENARIO = `
		import { deflateSync } from "node:zlib";
		import { embedPNG } from ${JSON.stringify(new URL("./png.ts", import.meta.url).href)};
		let streams = [];
		for (let kind of ["DecompressionStream", "CompressionStream"]) {
			let Native: typeof CompressionStream = globalThis[kind];
			globalThis[kind] = class extends Native {
				#writable;
				constructor(format) {
					super(format);
					let sizes = [];
					streams.push(sizes);
					let inner = super.writable.getWriter();
					this.#writable = new WritableStream({
						write(piece) { sizes.push(piece.byteLength); return inner.write(piece); },
						close: () => inner.close(),
					});
				}
				get writable() { return this.#writable; }
			};
		}
		let width = 600, height = 600, rowBytes = 1 + width * 4, state = 7;
		let rows = new Uint8Array(rowBytes * height);
		for (let i = 0; i < rows.length; i++) {
			state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
			rows[i] = i % rowBytes === 0 ? 0 : state >>> 24;
		}
		let data = deflateSync(rows);
		let chunk = (type, body) => {
			let out = new Uint8Array(12 + body.length);
			new DataView(out.buffer).setUint32(0, body.length);
			for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
			out.set(body, 8);
			return out;
		};
		let header = new Uint8Array(13);
		new DataView(header.buffer).setUint32(0, width);
		new DataView(header.buffer).setUint32(4, height);
		header[8] = 8;
		header[9] = 6;
		let parts: Uint8Array[] = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header)];
		for (let at = 0; at < data.length; at += 8192) parts.push(chunk("IDAT", data.subarray(at, at + 8192)));
		parts.push(chunk("IEND", new Uint8Array()));
		let file = new Uint8Array(await new Blob(parts).arrayBuffer());
		let embedded = await embedPNG(file);
		process.stdout.write(JSON.stringify({ embedded: embedded?.mask != null, streams }));
	`;

	test.skipIf(!BUN_AVAILABLE)("every write but each stream's last is over 128 KiB", () => {
		let run = spawnSync("bun", ["--eval", SCENARIO], { encoding: "utf8" });
		expect(run.stderr).toBe("");
		let { embedded, streams } = JSON.parse(run.stdout) as {
			embedded: boolean;
			streams: number[][];
		};
		expect(embedded).toBe(true);
		expect(streams).toHaveLength(3);
		let [color, alpha, inflater] = streams as [number[], number[], number[]];
		expect(inflater.length).toBeGreaterThan(1);
		for (let sizes of [color, alpha, inflater]) {
			for (let size of sizes.slice(0, -1)) expect(size).toBeGreaterThan(SYNCHRONOUS_LIMIT);
		}
	});
});
