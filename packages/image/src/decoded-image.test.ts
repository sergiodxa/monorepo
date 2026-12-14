/**
 * Tests for `DecodedImage` and `decoded` against a toy format: readers in any order run
 * the work once, bands replay as views, an `info()`-only read pauses after the header until
 * pixels are read, aborts at every stage cancel the input, failures reach every reader, and
 * every input kind, iteration, disposal and the events behave as the readers do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, isSuccess, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageBand } from "./image.js";

import { DecodedImage, decoded } from "./decoded-image.js";
import { ImageErrorEvent, ImageHeaderEvent, ImageProgressEvent } from "./events.js";
import { ImageError } from "./image.js";
import { createSlicer } from "./slicer.js";

const MAGIC = 0x77;

/** A toy file: the magic byte, width, height, then RGBA rows whose bytes count up. */
function toyFile(width: number, height: number): Uint8Array {
	let pixels = Array.from({ length: width * height * 4 }, (_, index) => index % 251);
	return Uint8Array.of(MAGIC, width, height, ...pixels);
}

/** The pixels a complete toy file of this size decodes to. */
function toyPixels(width: number, height: number): Uint8ClampedArray {
	return Uint8ClampedArray.from(toyFile(width, height).subarray(3));
}

/**
 * Decodes the toy format from `job.input` a byte at a time, publishing each finished row and
 * asking the slicer after it, so tests see rows arrive as the bytes do.
 */
async function toyDecoder(job: DecodedImage.Job): Promise<Result<void, ImageError>> {
	let slicer = createSlicer("toy", { signal: job.signal, budget: job.budget });
	let reader = job.input.getReader();
	let header: number[] = [];
	let image: Image | undefined;
	let offset = 0;
	while (true) {
		let next: Awaited<ReturnType<typeof reader.read>>;
		try {
			next = await reader.read();
		} catch (error) {
			if (error instanceof ImageError) return failure(error);
			return failure(new ImageError("toy", "truncated", "The input failed", { cause: error }));
		}
		if (next.done) break;
		for (let byte of next.value) {
			if (!image) {
				header.push(byte);
				if (header[0] !== MAGIC) return failure(new ImageError("toy", "corrupt", "Bad magic"));
				if (header.length < 3) continue;
				let [, width = 0, height = 0] = header;
				image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
				let resumed = await job.header({ format: "toy", width, height, alpha: true }, image);
				if (isFailure(resumed)) return resumed;
				continue;
			}
			if (offset >= image.data.length) continue;
			image.data[offset] = byte;
			offset += 1;
			if (offset % (image.width * 4) !== 0) continue;
			job.rows(offset / (image.width * 4));
			if (!slicer.due(image.width)) continue;
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
	}
	if (!image || offset < image.data.length) {
		return failure(new ImageError("toy", "truncated", "The file ended early"));
	}
	return success(undefined);
}

/**
 * A source serving `bytes` in chunks of `size`; from byte `stall` on, a pull never answers, like
 * a download that stopped arriving. `state` records what was read and the cancel reason.
 */
function source(bytes: Uint8Array, size = 1, stall = Infinity) {
	let state = { offset: 0, cancelled: false, reason: undefined as unknown };
	let stream = new ReadableStream<Uint8Array>(
		{
			pull(controller) {
				if (state.offset >= stall) return new Promise<void>(() => undefined);
				if (state.offset >= bytes.length) return controller.close();
				controller.enqueue(bytes.slice(state.offset, state.offset + size));
				state.offset += size;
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

/** A toy decode of `input`, counting how many times the decoder ran. */
function toy(input: DecodedImage.Input, options?: { signal?: AbortSignal; budget?: number }) {
	let runs = { count: 0 };
	let image = new DecodedImage("toy", input, options, (job) => {
		runs.count += 1;
		return toyDecoder(job);
	});
	return { image, runs };
}

/** Every band of `stream`. */
async function readBands(stream: ReadableStream<ImageBand>): Promise<ImageBand[]> {
	let bands: ImageBand[] = [];
	for await (let band of stream) bands.push(band);
	return bands;
}

/** Resolves after pending reads have had a chance to run. */
function tick(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

/** Asserts `result` is a failure with `code`, returning its error. */
function expectFailure(result: Result<unknown, ImageError>, code: ImageError.Code): ImageError {
	if (!isFailure(result)) throw new Error(`Expected a ${code} failure`);
	expect(result.error.code).toBe(code);
	return result.error;
}

describe("DecodedImage", () => {
	test("the constructor and decoded() return DecodedImage instances", () => {
		expect(toy(toyFile(1, 1)).image).toBeInstanceOf(DecodedImage);
		expect(decoded(decodedPixel())).toBeInstanceOf(DecodedImage);
	});

	test("decodes a buffer and a stream of 1-byte chunks to the same pixels", async () => {
		let fromBytes = unwrap(await toy(toyFile(3, 2)).image.image());
		let fromStream = unwrap(await toy(source(toyFile(3, 2), 1).stream).image.image());
		expect(fromBytes.data).toEqual(toyPixels(3, 2));
		expect(fromStream.data).toEqual(toyPixels(3, 2));
		expect(fromStream.width).toBe(3);
	});

	test("readers repeat in any order and the work runs once", async () => {
		let { image, runs } = toy(source(toyFile(2, 3), 5).stream);
		let early = readBands(image.bands());
		let pixels = unwrap(await image.image());
		expect(unwrap(await image.image())).toBe(pixels);
		expect(unwrap(await image.info())).toEqual({ format: "toy", width: 2, height: 3, alpha: true });
		let late = await readBands(image.bands());
		expect(late).toHaveLength(1);
		expect(late[0]?.data).toEqual(pixels.data);
		let rows = (await early).reduce((sum, band) => sum + band.height, 0);
		expect(rows).toBe(3);
		expect(runs.count).toBe(1);
	});

	test("bands arrive as rows decode, top-down, as views of the image's buffer", async () => {
		let { image } = toy(source(toyFile(2, 4), 1).stream);
		let bands = await readBands(image.bands());
		let pixels = unwrap(await image.image());
		expect(bands.length).toBeGreaterThan(1);
		let row = 0;
		for (let band of bands) {
			expect(band.y).toBe(row);
			expect(band.width).toBe(2);
			expect(band.data.buffer).toBe(pixels.data.buffer);
			row += band.height;
		}
		expect(row).toBe(4);
	});

	test("info() alone pauses after the header, holding the input", async () => {
		let { stream, state } = source(toyFile(4, 4), 1);
		let { image } = toy(stream);
		expect(unwrap(await image.info()).width).toBe(4);
		await tick();
		expect(state.offset).toBe(3);
		expect(state.cancelled).toBe(false);
	});

	test("image() after info() resumes a paused stream decode", async () => {
		let { stream, state } = source(toyFile(2, 2), 1);
		let { image, runs } = toy(stream);
		unwrap(await image.info());
		await tick();
		expect(unwrap(await image.image()).data).toEqual(toyPixels(2, 2));
		expect(state.cancelled).toBe(false);
		expect(runs.count).toBe(1);
	});

	test("bands() after info() resumes a paused stream decode from the first row", async () => {
		let { image, runs } = toy(source(toyFile(2, 3), 1).stream);
		unwrap(await image.info());
		await tick();
		let bands = await readBands(image.bands());
		expect(bands[0]?.y).toBe(0);
		expect(bands.reduce((rows, band) => rows + band.height, 0)).toBe(3);
		expect(unwrap(await image.image()).data).toEqual(toyPixels(2, 3));
		expect(runs.count).toBe(1);
	});

	test("image() after info() on a buffer decodes once", async () => {
		let { image, runs } = toy(toyFile(2, 2));
		unwrap(await image.info());
		expect(unwrap(await image.image()).data).toEqual(toyPixels(2, 2));
		expect(runs.count).toBe(1);
	});

	test("info() beside image() keeps the decode going", async () => {
		let { stream, state } = source(toyFile(2, 2), 1);
		let { image } = toy(stream);
		let [info, pixels] = await Promise.all([image.info(), image.image()]);
		expect(isSuccess(info) && isSuccess(pixels)).toBe(true);
		expect(state.cancelled).toBe(false);
	});

	test("a failure before the header reaches every reader", async () => {
		let { image } = toy(Uint8Array.of(1, 2, 3));
		expectFailure(await image.info(), "corrupt");
		expectFailure(await image.image(), "corrupt");
		await expect(readBands(image.bands())).rejects.toMatchObject({ code: "corrupt" });
	});

	test("a failure after the header keeps info and errors bands after the rows so far", async () => {
		let { image } = toy(toyFile(2, 3).subarray(0, 3 + 2 * 4 * 2));
		expect(isSuccess(await image.info())).toBe(true);
		expectFailure(await image.image(), "truncated");
		let reader = image.bands().getReader();
		expect((await reader.read()).value?.height).toBe(2);
		await expect(reader.read()).rejects.toMatchObject({ code: "truncated" });
	});

	test("a decoder that throws, ends without a header or misreports the header is corrupt", async () => {
		let throwing = new DecodedImage("toy", undefined, undefined, () => {
			throw new Error("bug");
		});
		let headless = new DecodedImage("toy", undefined, undefined, async () => success(undefined));
		let mismatched = new DecodedImage("toy", undefined, undefined, async (job) => {
			let image = { width: 2, height: 2, data: new Uint8ClampedArray(4) };
			return await job.header({ format: "toy", width: 2, height: 2, alpha: false }, image);
		});
		expect(expectFailure(await throwing.image(), "corrupt").cause).toBeInstanceOf(Error);
		expectFailure(await headless.image(), "corrupt");
		expectFailure(await mismatched.info(), "corrupt");
	});

	test("job.bytes() hands over a buffer input without a copy and joins a stream", async () => {
		let bytes = toyFile(1, 1);
		let seen: Uint8Array[] = [];
		/** A decoder that only records the whole input. */
		async function recorder(job: DecodedImage.Job): Promise<Result<void, ImageError>> {
			seen.push(unwrap(await job.bytes()));
			return await job.header({ format: "x", width: 1, height: 1, alpha: true }, decodedPixel());
		}
		unwrap(await new DecodedImage("x", bytes, undefined, recorder).image());
		unwrap(await new DecodedImage("x", source(bytes, 1).stream, undefined, recorder).image());
		expect(seen[0]).toBe(bytes);
		expect(seen[1]).toEqual(bytes);
	});
});

/** A 1×1 transparent image. */
function decodedPixel(): Image {
	return { width: 1, height: 1, data: new Uint8ClampedArray(4) };
}

describe("DecodedImage aborts", () => {
	let reason = new Error("navigated away");

	test("an abort before any reader cancels the input and fails every reader", async () => {
		let controller = new AbortController();
		let { stream, state } = source(toyFile(2, 2));
		let { image, runs } = toy(stream, { signal: controller.signal });
		controller.abort(reason);
		expect(state.reason).toBe(reason);
		expect(expectFailure(await image.info(), "aborted").cause).toBe(reason);
		expectFailure(await image.image(), "aborted");
		await expect(readBands(image.bands())).rejects.toMatchObject({ code: "aborted" });
		expect(runs.count).toBe(0);
	});

	test("an already-aborted signal fails at once", async () => {
		let { stream, state } = source(toyFile(2, 2));
		let { image } = toy(stream, { signal: AbortSignal.abort(reason) });
		expect(expectFailure(await image.image(), "aborted").cause).toBe(reason);
		expect(state.reason).toBe(reason);
	});

	test("an abort while waiting for bytes fails at once and cancels the input", async () => {
		let controller = new AbortController();
		let { stream, state } = source(toyFile(2, 2), 1, 6);
		let { image } = toy(stream, { signal: controller.signal });
		let pending = image.image();
		await tick();
		controller.abort(reason);
		expect(expectFailure(await pending, "aborted").cause).toBe(reason);
		await tick();
		expect(state.reason).toBe(reason);
	});

	test("an abort between slices stops the work at its next unit", async () => {
		let controller = new AbortController();
		let { image } = toy(toyFile(4, 50), { signal: controller.signal, budget: 0 });
		let reader = image.bands().getReader();
		await reader.read();
		controller.abort(reason);
		await expect(reader.read()).rejects.toMatchObject({ code: "aborted", cause: reason });
		expectFailure(await image.image(), "aborted");
		expect(isSuccess(await image.info())).toBe(true);
	});

	test("an abort while paused after the header cancels the input and fails readers", async () => {
		let controller = new AbortController();
		let { stream, state } = source(toyFile(2, 2), 1);
		let { image } = toy(stream, { signal: controller.signal });
		unwrap(await image.info());
		controller.abort(reason);
		await tick();
		expect(state.reason).toBe(reason);
		expect(expectFailure(await image.image(), "aborted").cause).toBe(reason);
		await expect(readBands(image.bands())).rejects.toMatchObject({ code: "aborted" });
		expect(unwrap(await image.info()).width).toBe(2);
	});

	test("an abort after the decode finished changes nothing", async () => {
		let controller = new AbortController();
		let { image } = toy(toyFile(2, 2), { signal: controller.signal });
		let pixels = unwrap(await image.image());
		controller.abort(reason);
		expect(unwrap(await image.image())).toBe(pixels);
		expect(await readBands(image.bands())).toHaveLength(1);
	});
});

describe("decoded", () => {
	test("wraps an image in memory with default header facts", async () => {
		let pixel = { ...decodedPixel(), orientation: 6 };
		let image = decoded(pixel);
		expect(unwrap(await image.info())).toEqual({
			format: "rgba",
			width: 1,
			height: 1,
			alpha: true,
		});
		expect(unwrap(await image.image())).toBe(pixel);
		let bands = await readBands(image.bands());
		expect(bands).toEqual([{ y: 0, width: 1, height: 1, data: pixel.data }]);
	});

	test("reports the format and alpha it is given", async () => {
		let info = unwrap(await decoded(decodedPixel(), { format: "png", alpha: false }).info());
		expect(info).toMatchObject({ format: "png", alpha: false });
	});
});

describe("DecodedImage inputs", () => {
	test("an ArrayBuffer decodes as a view of the same memory", async () => {
		let buffer = toyFile(2, 2).buffer as ArrayBuffer;
		expect(unwrap(await toy(buffer).image.image()).data).toEqual(toyPixels(2, 2));
		let seen: Uint8Array | undefined;
		let image = new DecodedImage("toy", buffer, undefined, async (job) => {
			let bytes = await job.bytes();
			if (isFailure(bytes)) return bytes;
			seen = bytes.data;
			return failure(new ImageError("toy", "corrupt", "Only the bytes were wanted"));
		});
		await image.image();
		expect(seen?.buffer).toBe(buffer);
	});

	test("a Blob decodes through its stream", async () => {
		let blob = new Blob([toyFile(3, 2) as Uint8Array<ArrayBuffer>]);
		expect(unwrap(await toy(blob).image.image()).data).toEqual(toyPixels(3, 2));
	});

	test("a Node stream decodes as an async iterable of chunks", async () => {
		let { Readable } = await import("node:stream");
		let file = toyFile(3, 3);
		let chunks = Array.from({ length: file.length }, (_, index) => file.subarray(index, index + 1));
		let { image } = toy(Readable.from(chunks));
		expect(unwrap(await image.image()).data).toEqual(toyPixels(3, 3));
	});

	test("a Node stream is destroyed when the decode is disposed before reading it", async () => {
		let { Readable } = await import("node:stream");
		let node = Readable.from([toyFile(2, 2)]);
		let { image } = toy(node);
		await image[Symbol.asyncDispose]();
		await tick();
		expect(node.destroyed).toBe(true);
		expectFailure(await image.image(), "aborted");
	});

	test("an async iterable is read one chunk at a time and returned on dispose", async () => {
		let state = { pulled: 0, returned: false };
		let file = toyFile(2, 2);
		async function* chunks(): AsyncGenerator<Uint8Array> {
			try {
				for (let byte of file) {
					state.pulled += 1;
					yield Uint8Array.of(byte);
				}
			} finally {
				state.returned = true;
			}
		}
		let { image } = toy(chunks());
		expect(unwrap(await image.info()).width).toBe(2);
		expect(state.pulled).toBeLessThan(file.length);
		await image[Symbol.asyncDispose]();
		expect(state.returned).toBe(true);
	});
});

describe("DecodedImage iteration", () => {
	test("for await reads the bands of a stream input, replaying from the first row", async () => {
		let { stream } = source(toyFile(2, 3), 2);
		let { image, runs } = toy(stream);
		let first: ImageBand[] = [];
		for await (let band of image) first.push(band);
		let second: ImageBand[] = [];
		for await (let band of image) second.push(band);
		expect(first.reduce((rows, band) => rows + band.height, 0)).toBe(3);
		expect(second).toEqual([{ y: 0, width: 2, height: 3, data: toyPixels(2, 3) }]);
		expect(runs.count).toBe(1);
	});

	test("a failure rejects the loop with the ImageError", async () => {
		let { image } = toy(Uint8Array.of(0x00, 1, 1));
		let caught: unknown;
		try {
			for await (let band of image) expect(band).toBeUndefined();
		} catch (error) {
			caught = error;
		}
		expect(caught).toBeInstanceOf(ImageError);
		expect(caught).toMatchObject({ code: "corrupt" });
	});
});

describe("DecodedImage disposal", () => {
	test("await using releases a decode paused after its header and cancels the input", async () => {
		let { stream, state } = source(toyFile(2, 2), 1);
		let { image } = toy(stream);
		{
			await using paused = image;
			expect(unwrap(await paused.info()).height).toBe(2);
			expect(state.cancelled).toBe(false);
		}
		expect(state.cancelled).toBe(true);
		let error = expectFailure(await image.image(), "aborted");
		expect(error.cause).toBeInstanceOf(DOMException);
		expect(error.cause).toMatchObject({ name: "AbortError" });
	});

	test("disposing before any reader cancels the input", async () => {
		let { stream, state } = source(toyFile(2, 2), 1);
		let { image, runs } = toy(stream);
		await image[Symbol.asyncDispose]();
		expect(state.cancelled).toBe(true);
		expectFailure(await image.image(), "aborted");
		expect(runs.count).toBe(0);
	});

	test("disposing a finished decode changes nothing", async () => {
		let { image } = toy(toyFile(2, 2));
		let pixels = unwrap(await image.image());
		await image[Symbol.asyncDispose]();
		expect(unwrap(await image.image())).toBe(pixels);
	});
});

describe("DecodedImage events", () => {
	/** Records every event of `image` by type, in order. */
	function record(image: DecodedImage, options?: AddEventListenerOptions) {
		let events: Event[] = [];
		for (let type of ["header", "progress", "load", "error"] as const) {
			image.addEventListener(type, (event: Event) => events.push(event), options);
		}
		return events;
	}

	test("header, progress and load fire in order with the decode's facts", async () => {
		let { image } = toy(toyFile(2, 4), { budget: Infinity });
		let events = record(image);
		await image.image();
		expect(events.map((event) => event.type)).toEqual(["header", "progress", "load"]);
		expect(events[0]).toBeInstanceOf(ImageHeaderEvent);
		expect((events[0] as ImageHeaderEvent).info).toMatchObject({ width: 2, height: 4 });
		expect(events[1]).toBeInstanceOf(ImageProgressEvent);
		expect(events[1]).toMatchObject({ rows: 4, height: 4 });
	});

	test("progress fires once per slice, not once per row", async () => {
		let whole = toy(toyFile(2, 4), { budget: Infinity }).image;
		let sliced = toy(toyFile(2, 4), { budget: 0 }).image;
		let wholeRows: number[] = [];
		let slicedRows: number[] = [];
		whole.addEventListener("progress", (event) => wholeRows.push(event.rows));
		sliced.addEventListener("progress", (event) => slicedRows.push(event.rows));
		await Promise.all([whole.image(), sliced.image()]);
		expect(wholeRows).toEqual([4]);
		expect(slicedRows).toEqual([1, 2, 3, 4]);
	});

	test("adding a listener starts no work", async () => {
		let { stream, state } = source(toyFile(2, 2), 1);
		let { image, runs } = toy(stream);
		record(image);
		await tick();
		expect(runs.count).toBe(0);
		expect(state.offset).toBe(0);
	});

	test("error fires beside the readers' failure, and is ignored with no listener", async () => {
		let { image } = toy(Uint8Array.of(0x00, 1, 1));
		let events = record(image);
		let error = expectFailure(await image.image(), "corrupt");
		expect(events).toHaveLength(1);
		expect(events[0]).toBeInstanceOf(ImageErrorEvent);
		expect((events[0] as ImageErrorEvent).error).toBe(error);
		expectFailure(await toy(Uint8Array.of(0x00, 1, 1)).image.image(), "corrupt");
	});

	test("once: true calls a listener once", async () => {
		let { image } = toy(toyFile(2, 4), { budget: 0 });
		let calls = 0;
		image.addEventListener("progress", () => (calls += 1), { once: true });
		await image.image();
		expect(calls).toBe(1);
	});

	test("events.once from node:events resolves on load", async () => {
		let { once } = await import("node:events");
		let { image } = toy(toyFile(2, 2));
		let loaded = once(image, "load");
		void image.image();
		let [event] = await loaded;
		expect((event as Event).type).toBe("load");
	});

	test("a listener added with an already-aborted signal is never called", async () => {
		let { image } = toy(toyFile(2, 4), { budget: 0 });
		let events = record(image, { signal: AbortSignal.abort() });
		await image.image();
		expect(events).toEqual([]);
	});

	test("aborting a listener's signal stops its calls while the decode continues", async () => {
		let { image } = toy(toyFile(2, 4), { budget: 0 });
		let listening = new AbortController();
		let heard: number[] = [];
		let all: number[] = [];
		image.addEventListener("progress", (event) => all.push(event.rows));
		image.addEventListener(
			"progress",
			(event) => {
				heard.push(event.rows);
				listening.abort();
			},
			{ signal: listening.signal },
		);
		expect(unwrap(await image.image()).height).toBe(4);
		expect(heard).toEqual([1]);
		expect(all).toEqual([1, 2, 3, 4]);
	});

	test("AbortSignal.any works as a listener's signal", async () => {
		let { image } = toy(toyFile(2, 4), { budget: 0 });
		let request = new AbortController();
		let done = new AbortController();
		let heard: number[] = [];
		image.addEventListener(
			"progress",
			(event) => {
				heard.push(event.rows);
				if (event.rows === 2) done.abort();
			},
			{ signal: AbortSignal.any([request.signal, done.signal]) },
		);
		await image.image();
		expect(heard).toEqual([1, 2]);
	});

	test("one signal for the decode and its listener stops the work and the listener", async () => {
		let controller = new AbortController();
		let { image } = toy(toyFile(2, 4), { budget: 0, signal: controller.signal });
		let events = record(image, { signal: controller.signal });
		image.addEventListener("progress", () => controller.abort(), { once: true });
		expectFailure(await image.image(), "aborted");
		expect(events.map((event) => event.type)).toEqual(["header", "progress"]);
	});
});
