/**
 * Tests for `Images` against fake codecs: routing by signature in registration order, MIME
 * type lookup, the `"format"` error for bytes no registered codec claims, and the stream
 * methods' replay of the sniffed bytes and fallback to whole-buffer codecs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image, ImageCodec, ImageInfo, ImageStream } from "./image.js";

import { collect } from "./collect.js";
import { ImageError } from "./image.js";
import { Images } from "./images.js";

/**
 * A codec claiming bytes that start with `magic`, whose probe and decode report `format` and a
 * 1×1 image, so a test can tell which codec answered.
 */
function fakeCodec(format: string, magic: number, mimeType = `image/${format}`): ImageCodec {
	return {
		format,
		mimeType,
		extensions: [format],
		sniff: (bytes) => bytes[0] === magic,
		probe: (): Result<ImageInfo, ImageError> =>
			success({ format, width: 1, height: 1, alpha: false }),
		decode: async (): Promise<Result<Image, ImageError>> =>
			success({ width: 1, height: magic, data: new Uint8ClampedArray(4) }),
	};
}

const ALPHA = fakeCodec("alpha", 0xaa);
const BETA = fakeCodec("beta", 0xbb);

describe("Images", () => {
	test("find returns the codec whose signature the bytes start with", () => {
		let images = new Images([ALPHA, BETA]);
		expect(images.find(Uint8Array.of(0xbb, 0))).toBe(BETA);
		expect(images.find(Uint8Array.of(0xaa))).toBe(ALPHA);
		expect(images.find(Uint8Array.of(0x00))).toBeUndefined();
	});

	test("the first registered codec wins when two claim the same bytes", () => {
		let shadow = fakeCodec("shadow", 0xaa);
		expect(new Images([ALPHA, shadow]).find(Uint8Array.of(0xaa))).toBe(ALPHA);
		expect(new Images([shadow, ALPHA]).find(Uint8Array.of(0xaa))).toBe(shadow);
	});

	test("probe and decode go to the claiming codec", async () => {
		let images = new Images([ALPHA, BETA]);
		expect(unwrap(images.probe(Uint8Array.of(0xbb))).format).toBe("beta");
		expect(unwrap(await images.decode(Uint8Array.of(0xbb))).height).toBe(0xbb);
	});

	test("unclaimed bytes fail with the format code and name the formats tried", async () => {
		let images = new Images([ALPHA, BETA]);
		let results: Result<unknown, ImageError>[] = [
			images.probe(Uint8Array.of(1)),
			await images.decode(Uint8Array.of(1)),
		];
		for (let result of results) {
			if (!isFailure(result)) throw new Error("Expected a failure");
			expect(result.error).toBeInstanceOf(ImageError);
			expect(result.error.code).toBe("format");
			expect(result.error.format).toBe("unknown");
			expect(result.error.message).toContain("alpha, beta");
		}
	});

	test("an empty registry claims nothing", async () => {
		let result = await new Images([]).decode(Uint8Array.of(0xaa));
		expect(isFailure(result) && result.error.code).toBe("format");
	});

	test("byMimeType ignores parameters, case and surrounding space", () => {
		let images = new Images([ALPHA, BETA]);
		expect(images.byMimeType("image/beta")).toBe(BETA);
		expect(images.byMimeType(" Image/ALPHA ; q=0.8")).toBe(ALPHA);
		expect(images.byMimeType("image/gamma")).toBeUndefined();
	});

	test("the registry keeps its own copy of the codec list", () => {
		let codecs = [ALPHA];
		let images = new Images(codecs);
		codecs.push(BETA);
		expect(images.codecs).toEqual([ALPHA]);
	});
});

/** A file of `length` bytes starting with `magic`, every later byte its own index. */
function file(magic: number, length: number): Uint8Array {
	let bytes = Uint8Array.from({ length }, (_, index) => index % 256);
	bytes[0] = magic;
	return bytes;
}

/** A source serving `bytes` one chunk of `size` per pull, recording pulls and cancellation. */
function source(bytes: Uint8Array, size = 1) {
	let state = { offset: 0, cancelled: false };
	let stream = new ReadableStream<Uint8Array>(
		{
			pull(controller) {
				if (state.offset >= bytes.length) return controller.close();
				controller.enqueue(bytes.slice(state.offset, state.offset + size));
				state.offset += size;
			},
			cancel() {
				state.cancelled = true;
			},
		},
		{ highWaterMark: 0 },
	);
	return { stream, state };
}

/** Every byte of `stream`, joined. */
async function drain(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
	let parts: number[] = [];
	for await (let chunk of stream) parts.push(...chunk);
	return Uint8Array.from(parts);
}

/**
 * A codec with stream methods: `probeStream` reads four bytes and cancels, reporting the fourth
 * as the width; `decodeStream` keeps every byte it reads in `received`.
 */
function streamingCodec() {
	let received: Uint8Array[] = [];
	let codec: ImageCodec = {
		...fakeCodec("stream", 0xcc),
		async probeStream(input) {
			let reader = input.getReader();
			let head: number[] = [];
			while (head.length < 4) {
				let next = await reader.read();
				if (next.done) break;
				head.push(...next.value);
			}
			await reader.cancel();
			return success({ format: "stream", width: head[3] ?? 0, height: 1, alpha: false });
		},
		async decodeStream(input, options) {
			received.push(await drain(input));
			if (options?.budget === 0) return failure(new ImageError("stream", "corrupt", "budget"));
			let info = { format: "stream", width: 1, height: 1, alpha: false };
			return success({ info, bands: new ReadableStream() } satisfies ImageStream);
		},
	};
	return { codec, received };
}

describe("Images streams", () => {
	test("probeStream hands the codec the sniffed bytes first, then cancels the source", async () => {
		let { codec } = streamingCodec();
		let { stream, state } = source(file(0xcc, 1000));
		let info = unwrap(await new Images([ALPHA, codec]).probeStream(stream));
		expect(info.width).toBe(3);
		expect(state.cancelled).toBe(true);
		expect(state.offset).toBeLessThan(1000);
	});

	test("decodeStream replays every byte in order across 1-byte chunks", async () => {
		let { codec, received } = streamingCodec();
		let bytes = file(0xcc, 300);
		let { stream } = source(bytes, 1);
		unwrap(await new Images([codec]).decodeStream(stream));
		expect(received[0]).toEqual(bytes);
	});

	test("decodeStream replays chunks that straddle the sniffing boundary", async () => {
		let { codec, received } = streamingCodec();
		let bytes = file(0xcc, 101);
		let { stream } = source(bytes, 7);
		unwrap(await new Images([codec]).decodeStream(stream));
		expect(received[0]).toEqual(bytes);
	});

	test("decodeStream replays a file shorter than the sniffing window", async () => {
		let { codec, received } = streamingCodec();
		let bytes = file(0xcc, 5);
		unwrap(await new Images([codec]).decodeStream(source(bytes, 2).stream));
		expect(received[0]).toEqual(bytes);
	});

	test("decodeStream passes the run options to the codec", async () => {
		let { codec } = streamingCodec();
		let result = await new Images([codec]).decodeStream(source(file(0xcc, 40)).stream, {
			budget: 0,
		});
		expect(isFailure(result) && result.error.message).toBe("budget");
	});

	test("a codec without stream methods reads the whole stream and decodes it as one band", async () => {
		let pixel: Image = { width: 1, height: 1, data: Uint8ClampedArray.of(1, 2, 3, 4) };
		let whole: ImageCodec = { ...BETA, decode: async () => success(pixel) };
		let images = new Images([ALPHA, whole]);
		let info = unwrap(await images.probeStream(source(file(0xbb, 64), 3).stream));
		expect(info.format).toBe("beta");
		let decoded = unwrap(await images.decodeStream(source(file(0xbb, 64), 3).stream));
		expect(decoded.info.format).toBe("beta");
		expect(unwrap(await collect(decoded))).toEqual(pixel);
	});

	test("the fallback hands the whole file to probe and decode", async () => {
		let seen: Uint8Array[] = [];
		let codec: ImageCodec = {
			...fakeCodec("whole", 0xdd),
			probe(bytes) {
				seen.push(bytes);
				return success({ format: "whole", width: 1, height: 1, alpha: false });
			},
		};
		let bytes = file(0xdd, 90);
		unwrap(await new Images([codec]).decodeStream(source(bytes, 1).stream));
		expect(seen[0]).toEqual(bytes);
	});

	test("unclaimed streams fail with format and cancel the source", async () => {
		let images = new Images([ALPHA]);
		let reads: Array<(input: ReadableStream<Uint8Array>) => Promise<Result<unknown, ImageError>>> =
			[
				(input: ReadableStream<Uint8Array>) => images.probeStream(input),
				(input: ReadableStream<Uint8Array>) => images.decodeStream(input),
			];
		for (let read of reads) {
			let { stream, state } = source(file(0x01, 1000), 1);
			let result = await read(stream);
			expect(isFailure(result) && result.error.code).toBe("format");
			expect(state.cancelled).toBe(true);
			expect(state.offset).toBe(32);
		}
	});

	test("an empty stream is claimed by no codec", async () => {
		let result = await new Images([ALPHA]).decodeStream(new Blob([]).stream());
		expect(isFailure(result) && result.error.code).toBe("format");
	});

	test("a source that errors fails with truncated", async () => {
		let cause = new Error("connection reset");
		let stream = new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(Uint8Array.of(0xaa));
				controller.error(cause);
			},
		});
		let result = await new Images([ALPHA]).probeStream(stream);
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error.code).toBe("truncated");
		expect(result.error.cause).toBe(cause);
	});
});

describe("ImageError", () => {
	test("carries the format, code and cause", () => {
		let cause = new Error("inner");
		let error = new ImageError("png", "corrupt", "The IHDR chunk's CRC does not match", { cause });
		expect(error).toBeInstanceOf(Error);
		expect(error.name).toBe("ImageError");
		expect(error.format).toBe("png");
		expect(error.code).toBe("corrupt");
		expect(error.cause).toBe(cause);
	});
});
