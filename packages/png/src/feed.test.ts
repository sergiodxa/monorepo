/**
 * Tests for how `decode` feeds compressed image data to the platform inflater: received data
 * goes in writes large enough that Bun inflates them off the event loop, data still arriving
 * is written as soon as the input waits, and a large decode lets timers run while it works.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { spawnSync } from "node:child_process";

import type { Image } from "@sdxc/image";

import { isSuccess, unwrap } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SIGNATURE, writeChunk } from "./chunks.js";
import { decode } from "./decode.js";
import { encode } from "./encode.js";

/** The largest write Bun's `DecompressionStream` inflates on the calling thread. */
const SYNCHRONOUS_LIMIT = 1 << 17;

/** Whether a `bun` executable is on PATH, so the Bun half of the timer test can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

/** Noise in every channel, so the compressed data is about as large as the pixels. */
function noise(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let state = 7;
	for (let index = 0; index < data.length; index++) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		data[index] = state >>> 24;
	}
	return { width, height, data };
}

/** `image` written as a PNG whose image data is split into `IDAT` chunks of `size` bytes. */
async function png(image: Image, size: number): Promise<{ bytes: Uint8Array; data: number }> {
	let file = unwrap(await encode(image).bytes(), (error) => {
		throw error;
	});
	let view = new DataView(file.buffer, file.byteOffset, file.byteLength);
	let before: Uint8Array[] = [];
	let after: Uint8Array[] = [];
	let data: number[] = [];
	for (let offset = SIGNATURE.length; offset < file.length;) {
		let length = view.getUint32(offset);
		let type = String.fromCharCode(...file.subarray(offset + 4, offset + 8));
		let chunk = file.subarray(offset, offset + 12 + length);
		if (type === "IDAT") data.push(...file.subarray(offset + 8, offset + 8 + length));
		else (data.length > 0 ? after : before).push(chunk);
		offset += 12 + length;
	}
	let compressed = Uint8Array.from(data);
	let idats: Uint8Array[] = [];
	for (let offset = 0; offset < compressed.length; offset += size) {
		idats.push(writeChunk("IDAT", compressed.subarray(offset, offset + size)));
	}
	let parts = [SIGNATURE, ...before, ...idats, ...after];
	let bytes = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
	let at = 0;
	for (let part of parts) {
		bytes.set(part, at);
		at += part.length;
	}
	return { bytes, data: compressed.length };
}

/** The sizes of every write `decode` makes to a `DecompressionStream`, in order. */
function recordWrites(): number[] {
	let sizes: number[] = [];
	/** A `DecompressionStream` that notes the size of each write before passing it on. */
	class Recording extends DecompressionStream {
		/** The writable side handed to callers, forwarding to the real inflater. */
		readonly #writable: WritableStream<BufferSource>;

		/** Wraps the inflater's writable side for `format`. */
		constructor(format: CompressionFormat) {
			super(format);
			let inner = super.writable.getWriter();
			this.#writable = new WritableStream<BufferSource>({
				write(chunk) {
					sizes.push(chunk.byteLength);
					return inner.write(chunk);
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
	vi.stubGlobal("DecompressionStream", Recording);
	return sizes;
}

/** `bytes` as a stream that hands out `size`-byte pieces as fast as they are read. */
function queued(bytes: Uint8Array, size: number): ReadableStream<Uint8Array> {
	let offset = 0;
	return new ReadableStream<Uint8Array>(
		{
			pull(controller) {
				if (offset >= bytes.length) return controller.close();
				controller.enqueue(bytes.slice(offset, offset + size));
				offset += size;
			},
		},
		{ highWaterMark: 0 },
	);
}

/** Every write but the last is over Bun's synchronous limit, and together they hold `data`. */
function expectLargeWrites(sizes: number[], data: number): void {
	expect(sizes.reduce((total, size) => total + size, 0)).toBe(data);
	expect(sizes.length).toBeGreaterThan(1);
	for (let size of sizes.slice(0, -1)) expect(size).toBeGreaterThan(SYNCHRONOUS_LIMIT);
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("decode feeds the inflater", () => {
	test("small IDAT chunks of a whole file are joined into writes over 128 KiB", async () => {
		let image = noise(400, 400);
		let { bytes, data } = await png(image, 8192);
		let sizes = recordWrites();
		let decoded = unwrap(await decode(bytes).image());
		expectLargeWrites(sizes, data);
		expect(decoded.data).toEqual(image.data);
	});

	test("one large IDAT is written in pieces of at most 256 KiB", async () => {
		let image = noise(400, 400);
		let { bytes, data } = await png(image, Infinity);
		let sizes = recordWrites();
		let decoded = unwrap(await decode(bytes).image());
		expectLargeWrites(sizes, data);
		for (let size of sizes) expect(size).toBeLessThanOrEqual(2 * SYNCHRONOUS_LIMIT);
		expect(decoded.data).toEqual(image.data);
	});

	test("a stream's small queued pieces are joined into writes over 128 KiB", async () => {
		let image = noise(400, 400);
		let { bytes, data } = await png(image, 65536);
		let sizes = recordWrites();
		let decoded = unwrap(await decode(queued(bytes, 16384)).image());
		expectLargeWrites(sizes, data);
		expect(decoded.data).toEqual(image.data);
	});

	test("data received before the input waits is written, so rows arrive early", async () => {
		let { bytes } = await png(noise(200, 200), 8192);
		let half = bytes.length >> 1;
		let input = new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(bytes.slice(0, half));
			},
		});
		let controller = new AbortController();
		let reader = decode(input, { signal: controller.signal }).bands().getReader();
		let first = await reader.read();
		expect(first.done).toBe(false);
		expect(first.value?.height).toBeGreaterThan(0);
		controller.abort();
		await reader.cancel().catch(() => undefined);
	});
});

describe("a large decode shares the event loop", () => {
	/**
	 * Decodes a 1000×1000 noise PNG without slicing and reports whether a timer set just before
	 * the decode ran before it finished, which needs the inflate to run off the event loop.
	 */
	const SCENARIO = `
		import { decode } from ${JSON.stringify(new URL("./decode.ts", import.meta.url).href)};
		import { encode } from ${JSON.stringify(new URL("./encode.ts", import.meta.url).href)};
		let width = 1000, height = 1000, data = new Uint8ClampedArray(width * height * 4), state = 7;
		for (let i = 0; i < data.length; i++) {
			state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
			data[i] = state >>> 24;
		}
		let bytes = (await encode({ width, height, data }).bytes()).data;
		let fired = false;
		setTimeout(() => { fired = true; }, 0);
		let result = await decode(bytes, { budget: Infinity }).image();
		process.stdout.write(JSON.stringify({ decoded: "data" in result, fired }));
	`;

	test("a timer set before the decode runs before it finishes", async () => {
		let image = noise(1000, 1000);
		let bytes = unwrap(await encode(image).bytes());
		let fired = false;
		setTimeout(() => {
			fired = true;
		}, 0);
		let result = await decode(bytes, { budget: Infinity }).image();
		expect(isSuccess(result)).toBe(true);
		expect(fired).toBe(true);
	});

	test.skipIf(!BUN_AVAILABLE)("under Bun too, whose inflater can run on the caller", () => {
		let run = spawnSync("bun", ["--eval", SCENARIO], { encoding: "utf8" });
		expect(run.stderr).toBe("");
		expect(JSON.parse(run.stdout)).toEqual({ decoded: true, fired: true });
	});
});
