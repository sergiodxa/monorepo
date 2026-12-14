import { readFile } from "node:fs/promises";

/**
 * Tests for decoding from a stream and encoding band by band: input split at every byte
 * decodes to the same pixels, bands arrive in order, a decoding source re-encodes losslessly,
 * and an abort fails the readers and cancels the input.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image, ImageBand } from "@sdxc/image";

import { DecodedImage, EncodedImage } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import platform from "#platform/zlib";

import type { ZlibPlatform } from "./platform/types.js";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import node from "./platform/zlib.node.js";
import web from "./platform/zlib.web.js";

/** A deterministic image with gradients, noise and partial transparency. */
function sample(width: number, height: number, opaque = false): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let state = 9;
	for (let index = 0; index < data.length; index++) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		let pixel = index >> 2;
		let x = pixel % width;
		let y = Math.floor(pixel / width);
		let alpha = opaque ? 255 : (x * 7) & 0xff;
		data[index] = index % 4 === 3 ? alpha : (x + y * 3 + (state >>> 29)) & 0xff;
	}
	return { width, height, data };
}

/** The file `encode` wrote, failing the test on an encode error. */
async function file(encoded: EncodedImage): Promise<Uint8Array> {
	return unwrap(await encoded.bytes(), (error) => {
		throw error;
	});
}

/** The pixels a decode produced, failing the test on a decode error. */
async function pixels(decoded: DecodedImage): Promise<Image> {
	return unwrap(await decoded.image(), (error) => {
		throw error;
	});
}

/**
 * `bytes` as a stream of `size`-byte pieces; `hold` stops it after that many bytes until it
 * is cancelled, and `state` records how far it was read and the cancellation.
 */
function pieces(bytes: Uint8Array, size: number, hold = Infinity) {
	let state = { offset: 0, cancelled: false, reason: undefined as unknown };
	let stream = new ReadableStream<Uint8Array>(
		{
			async pull(controller) {
				if (state.offset >= hold) return new Promise<void>(() => undefined);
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

/** Every band a stream yields, in order. */
async function bands(stream: ReadableStream<ImageBand>): Promise<ImageBand[]> {
	let found: ImageBand[] = [];
	for (
		let reader = stream.getReader(), read = await reader.read();
		!read.done;
		read = await reader.read()
	) {
		found.push(read.value);
	}
	return found;
}

/** The files to stream: the fixtures from another encoder and two written here. */
async function files(): Promise<Array<[string, Uint8Array]>> {
	let names = ["gray-16bit.png", "gray-1bit.png", "palette-4bit-trns.png", "rgba-8bit.png"];
	let list: Array<[string, Uint8Array]> = await Promise.all(
		names.map(async (name): Promise<[string, Uint8Array]> => [
			name,
			new Uint8Array(await readFile(new URL(`fixtures/${name}`, import.meta.url))),
		]),
	);
	list.push(["RGBA 40×30", await file(encode(sample(40, 30)))]);
	list.push(["RGB 33×17", await file(encode(sample(33, 17, true)))]);
	return list;
}

/**
 * Routes the package's zlib through `variant` for every test in the calling `describe`, so one
 * suite covers the `node:zlib` streams and the compression streams on Node.
 */
function useZlib(variant: ZlibPlatform): void {
	let { deflate, inflate } = variant;
	beforeEach(() => {
		vi.spyOn(platform, "deflate").mockImplementation(deflate);
		vi.spyOn(platform, "inflate").mockImplementation(inflate);
	});
	afterEach(() => {
		vi.restoreAllMocks();
	});
}

describe.each([node, web])("decode from a stream, through the $variant zlib", (variant) => {
	useZlib(variant);

	test("decode and encode return DecodedImage and EncodedImage instances", async () => {
		let bytes = await file(encode(sample(2, 2)));
		expect(decode(bytes)).toBeInstanceOf(DecodedImage);
		expect(decode(pieces(bytes, 1).stream)).toBeInstanceOf(DecodedImage);
		expect(encode(sample(2, 2))).toBeInstanceOf(EncodedImage);
		expect(encode(decode(bytes))).toBeInstanceOf(EncodedImage);
	});

	test("input split into one-byte pieces decodes to the same pixels", async () => {
		for (let [name, bytes] of await files()) {
			let whole = await pixels(decode(bytes));
			let streamed = await pixels(decode(pieces(bytes, 1).stream));
			expect([...streamed.data], name).toEqual([...whole.data]);
		}
	});

	test("bands cover every row from the top, in order, as views of the image", async () => {
		let bytes = await file(encode(sample(64, 600)));
		let decoded = decode(pieces(bytes, 97).stream);
		let found = await bands(decoded.bands());
		expect(found.length).toBeGreaterThan(1);
		let y = 0;
		for (let band of found) {
			expect(band.y).toBe(y);
			expect(band.data.length).toBe(band.width * band.height * 4);
			y += band.height;
		}
		expect(y).toBe(600);
		let image = await pixels(decoded);
		expect(found[0]?.data.buffer).toBe(image.data.buffer);
	});

	test("a second bands() replays from the first row", async () => {
		let decoded = decode(await file(encode(sample(8, 9))));
		await pixels(decoded);
		let replay = await bands(decoded.bands());
		expect(replay[0]?.y).toBe(0);
		expect(replay.reduce((rows, band) => rows + band.height, 0)).toBe(9);
	});

	test("info() pauses after the header and image() resumes it to the same pixels", async () => {
		let bytes = await file(encode(sample(50, 40)));
		let input = pieces(bytes, 1);
		let decoded = decode(input.stream);
		let info = unwrap(await decoded.info());
		expect(info).toEqual({ format: "png", width: 50, height: 40, alpha: true });
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(input.state.cancelled).toBe(false);
		expect(input.state.offset).toBeLessThan(bytes.length);
		let image = await pixels(decoded);
		expect([...image.data]).toEqual([...(await pixels(decode(bytes))).data]);
	});

	test("an abort while paused after the header cancels the input with its reason", async () => {
		let bytes = await file(encode(sample(50, 40)));
		let input = pieces(bytes, 1);
		let controller = new AbortController();
		let reason = new Error("stop");
		let decoded = decode(input.stream, { signal: controller.signal });
		unwrap(await decoded.info());
		controller.abort(reason);
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(input.state.reason).toBe(reason);
		let outcome = await decoded.image();
		expect(isFailure(outcome) && outcome.error.code).toBe("aborted");
	});

	test("an abort while waiting for bytes fails every reader and cancels the input", async () => {
		let bytes = await file(encode(sample(50, 40)));
		let input = pieces(bytes, 50, 200);
		let controller = new AbortController();
		let decoded = decode(input.stream, { signal: controller.signal });
		let result = decoded.image();
		unwrap(await decoded.info());
		controller.abort(new Error("stop"));
		let outcome = await result;
		expect(isFailure(outcome) && outcome.error.code).toBe("aborted");
		await expect(bands(decoded.bands())).rejects.toMatchObject({ code: "aborted" });
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(input.state.cancelled).toBe(true);
	});

	test("a signal aborted before reading fails with aborted", async () => {
		let bytes = await file(encode(sample(4, 4)));
		let result = await decode(bytes, { signal: AbortSignal.abort() }).image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});

	test("a budget of zero still decodes, yielding after every row", async () => {
		let source = sample(30, 25);
		let image = await pixels(decode(await file(encode(source)), { budget: 0 }));
		expect([...image.data]).toEqual([...source.data]);
	});
});

describe.each([node, web])("encode, through the $variant zlib", (variant) => {
	useZlib(variant);

	test("stream() and bytes() write the same file", async () => {
		let encoded = encode(sample(20, 20));
		let streamed = new Uint8Array(await new Response(encoded.stream()).arrayBuffer());
		expect([...streamed]).toEqual([...(await file(encoded))]);
	});

	test("a decoding source re-encodes band by band to the same pixels", async () => {
		let source = sample(70, 90);
		let bytes = await file(encode(source));
		let transcoded = await file(encode(decode(pieces(bytes, 33).stream)));
		expect([...(await pixels(decode(transcoded))).data]).toEqual([...source.data]);
	});

	test("an opaque decoding source is written without alpha", async () => {
		let bytes = await file(encode(sample(10, 10, true)));
		let transcoded = await file(encode(decode(bytes), { palette: false }));
		expect(transcoded[25]).toBe(2);
	});

	test("an abort fails the readers and stops the decode feeding the encode", async () => {
		let bytes = await file(encode(sample(50, 40)));
		let input = pieces(bytes, 50, 300);
		let controller = new AbortController();
		let encoded = encode(decode(input.stream), { signal: controller.signal });
		let result = encoded.bytes();
		await new Promise((resolve) => setTimeout(resolve, 10));
		controller.abort();
		let outcome = await result;
		expect(isFailure(outcome) && outcome.error.code).toBe("aborted");
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(input.state.cancelled).toBe(true);
	});

	test("a budget of zero still encodes, yielding after every row", async () => {
		let source = sample(30, 25);
		let bytes = await file(encode(source, { budget: 0 }));
		expect([...(await pixels(decode(bytes))).data]).toEqual([...source.data]);
	});
});
