import { readFile } from "node:fs/promises";

/**
 * Tests for decoding WebP from a stream: input split at every byte decodes to the same pixels,
 * lossy bands arrive in order a macroblock row at a time, `info()` leaves the rest to read, and
 * an abort before, during or after the work fails the readers and cancels the input.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageBand } from "@sdxc/image";

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";

/** The bytes of `fixtures/<name>`. */
async function fixture(name: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(new URL(`./fixtures/${name}`, import.meta.url)));
}

/** A stream of `bytes` in chunks of `size`, recording whether and why it was cancelled. */
function chunked(bytes: Uint8Array, size: number) {
	let state = { cancelled: false, reason: undefined as unknown, pulled: 0 };
	let offset = 0;
	let stream = new ReadableStream<Uint8Array>(
		{
			pull(controller) {
				state.pulled += 1;
				if (offset >= bytes.length) return controller.close();
				controller.enqueue(bytes.slice(offset, offset + size));
				offset += size;
			},
			cancel(reason) {
				state.cancelled = true;
				state.reason = reason;
			},
		},
		{ highWaterMark: 0 },
	);
	return { stream, state };
}

/** A stream that delivers the first `length` bytes, then waits forever for the rest. */
function stalled(bytes: Uint8Array, length: number) {
	let state = { cancelled: false, reason: undefined as unknown };
	let stream = new ReadableStream<Uint8Array>({
		start(controller) {
			controller.enqueue(bytes.slice(0, length));
		},
		cancel(reason) {
			state.cancelled = true;
			state.reason = reason;
		},
	});
	return { stream, state };
}

/** Every band of a decode, in the order they arrive. */
async function collect(stream: ReadableStream<ImageBand>): Promise<ImageBand[]> {
	let bands: ImageBand[] = [];
	for await (let band of stream) bands.push(band);
	return bands;
}

/** Resolves once pending promise callbacks and one macrotask have run. */
function tick(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("streaming", () => {
	test.each([
		"lossy-strong.webp",
		"lossy-low.webp",
		"lossy-alpha.webp",
		"alpha-gradient.webp",
		"lossless-z9.webp",
		"lossless-pal13.webp",
		"animated.webp",
	])("%s in 1-byte chunks decodes to the same pixels", async (name) => {
		let bytes = await fixture(name);
		let whole = unwrap(await decode(bytes).image());
		let { stream } = chunked(bytes, 1);
		let streamed = unwrap(await decode(stream).image());
		expect(streamed.width).toBe(whole.width);
		expect(streamed.animated).toBe(whole.animated);
		expect(streamed.data).toEqual(whole.data);
	});

	test("lossy bands cover the image in order, in more than one band", async () => {
		let bytes = await fixture("lossy-low.webp");
		let whole = unwrap(await decode(bytes).image());
		let bands = await collect(decode(bytes, { budget: 0, thread: false }).bands());
		expect(bands.length).toBeGreaterThan(1);
		let y = 0;
		for (let band of bands) {
			expect(band.y).toBe(y);
			expect(band.width).toBe(whole.width);
			expect(band.height).toBeGreaterThan(0);
			expect(band.data.length).toBe(band.width * band.height * 4);
			let offset = band.y * whole.width * 4;
			expect(band.data).toEqual(whole.data.subarray(offset, offset + band.data.length));
			y += band.height;
		}
		expect(y).toBe(whole.height);
	});

	test("a lossless image publishes its rows once, as one band", async () => {
		let bytes = await fixture("lossless-z9.webp");
		let bands = await collect(decode(bytes, { budget: 0, thread: false }).bands());
		let image = unwrap(await decode(bytes).image());
		expect(bands.map((band) => [band.y, band.height])).toEqual([[0, image.height]]);
	});

	test("lossy rows are published while later bytes are still on their way", async () => {
		let bytes = await fixture("lossy-low.webp");
		let { stream } = stalled(bytes, bytes.length - 40);
		let reader = decode(stream).bands().getReader();
		let first = await reader.read();
		expect(first.done).toBe(false);
		expect(first.value?.y).toBe(0);
		await reader.cancel();
	});

	test("info() then image() on a stream decodes the whole image", async () => {
		let bytes = await fixture("lossy-strong.webp");
		let whole = unwrap(await decode(bytes).image());
		let { stream } = chunked(bytes, 16);
		let decoded = decode(stream);
		let info = unwrap(await decoded.info());
		expect(info).toEqual({
			format: "webp",
			width: whole.width,
			height: whole.height,
			alpha: false,
		});
		let image = unwrap(await decoded.image());
		expect(image.data).toEqual(whole.data);
	});
});

describe("abort", () => {
	test("an abort before any reader cancels the input and fails every reader", async () => {
		let bytes = await fixture("lossy-strong.webp");
		let { stream, state } = chunked(bytes, 64);
		let controller = new AbortController();
		let decoded = decode(stream, { signal: controller.signal });
		controller.abort("gone");
		await tick();
		expect(state.cancelled).toBe(true);
		let result = await decoded.image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
		let info = await decoded.info();
		expect(isFailure(info) && info.error.code).toBe("aborted");
	});

	test("an abort while waiting for bytes fails at once and cancels the input", async () => {
		let bytes = await fixture("lossy-strong.webp");
		let { stream, state } = stalled(bytes, bytes.length >> 1);
		let controller = new AbortController();
		let decoded = decode(stream, { signal: controller.signal });
		let pending = decoded.image();
		unwrap(await decoded.info());
		await tick();
		controller.abort("gone");
		let result = await pending;
		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(isFailure(result) && result.error.cause).toBe("gone");
		await tick();
		expect(state.cancelled).toBe(true);
	});

	test("an abort mid-decode stops at the next row and errors the bands", async () => {
		let bytes = await fixture("lossy-low.webp");
		let controller = new AbortController();
		let decoded = decode(bytes, { signal: controller.signal, budget: 0 });
		let reader = decoded.bands().getReader();
		let first = await reader.read();
		expect(first.value?.y).toBe(0);
		controller.abort("gone");
		let rest = await reader.read().then(
			() => undefined,
			(error: unknown) => error,
		);
		expect(rest).toMatchObject({ code: "aborted" });
		let result = await decoded.image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});

	test("an abort after the image resolved leaves every reader as it was", async () => {
		let bytes = await fixture("lossy-alpha.webp");
		let controller = new AbortController();
		let decoded = decode(bytes, { signal: controller.signal });
		let image = unwrap(await decoded.image());
		controller.abort("late");
		let again = await decoded.image();
		expect(isSuccess(again) && again.data).toBe(image);
		let bands = await collect(decoded.bands());
		expect(bands.reduce((rows, band) => rows + band.height, 0)).toBe(image.height);
	});
});
