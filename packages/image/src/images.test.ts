/**
 * Tests for `Images` against fake codecs: routing by signature in registration order, MIME
 * type lookup, the `"format"` error for input no registered codec claims, and a stream's
 * sniffing from any input: the codec reads every byte from the first, aborts and disposal
 * cancel the source, and the codec's events reach the sniffed decode.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ImageCodec, ImageInfo } from "./image.js";

import { DecodedImage } from "./decoded-image.js";
import { ImageError } from "./image.js";
import { Images } from "./images.js";

/** A test codec, with the whole inputs and the options its decodes received. */
interface FakeCodec extends ImageCodec {
	received: Uint8Array[];
	options: Array<ImageCodec.RunOptions | undefined>;
}

/**
 * A codec claiming bytes that start with `magic`. Its decode reads the whole input and reports
 * a 1×1 image whose first byte is `magic`, so a test can tell which codec answered.
 */
function fakeCodec(format: string, magic: number, mimeType = `image/${format}`): FakeCodec {
	let received: Uint8Array[] = [];
	let options: Array<ImageCodec.RunOptions | undefined> = [];
	return {
		format,
		mimeType,
		extensions: [format],
		received,
		options,
		sniff: (bytes) => bytes[0] === magic,
		probe: (): Result<ImageInfo, ImageError> =>
			success({ format, width: 1, height: 1, alpha: false }),
		decode(input, run) {
			options.push(run);
			return new DecodedImage(format, input, run, async (job) => {
				let bytes = await job.bytes();
				if (isFailure(bytes)) return bytes;
				received.push(bytes.data);
				let image = { width: 1, height: 1, data: Uint8ClampedArray.of(magic, 0, 0, 0) };
				return await job.header({ format, width: 1, height: 1, alpha: false }, image);
			});
		},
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

	test("decode returns a DecodedImage for bytes, streams and unclaimed input", () => {
		let images = new Images([ALPHA]);
		expect(images.decode(Uint8Array.of(0xaa))).toBeInstanceOf(DecodedImage);
		expect(images.decode(source(file(0xaa, 40)).stream)).toBeInstanceOf(DecodedImage);
		expect(images.decode(Uint8Array.of(0x00))).toBeInstanceOf(DecodedImage);
	});

	test("probe and decode go to the claiming codec", async () => {
		let images = new Images([ALPHA, BETA]);
		expect(unwrap(images.probe(Uint8Array.of(0xbb))).format).toBe("beta");
		expect(unwrap(await images.decode(Uint8Array.of(0xbb)).image()).data[0]).toBe(0xbb);
	});

	test("unclaimed input fails every reader with format and names the formats tried", async () => {
		let images = new Images([ALPHA, BETA]);
		let fromBytes = images.decode(Uint8Array.of(1));
		let fromStream = images.decode(new Blob([Uint8Array.of(1)]).stream());
		let results: Result<unknown, ImageError>[] = [
			images.probe(Uint8Array.of(1)),
			await fromBytes.info(),
			await fromBytes.image(),
			await fromStream.info(),
			await fromStream.image(),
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
		let result = await new Images([]).decode(Uint8Array.of(0xaa)).image();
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

/**
 * A source serving `bytes` one chunk of `size` per pull, recording pulls and the cancel
 * reason; from byte `stall` on, a pull never answers, like a download that stopped arriving.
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

/**
 * A codec whose decode reports its header after reading `header` bytes from the stream and
 * then reads the rest, so an `info()`-only read pauses it after the header.
 */
function headerFirstCodec(header: number): ImageCodec {
	return {
		...fakeCodec("lead", 0xcc),
		decode(input, options) {
			return new DecodedImage("lead", input, options, async (job) => {
				let read = 0;
				for await (let chunk of job.input) {
					read += chunk.length;
					if (read < header) continue;
					let image = { width: 1, height: 1, data: new Uint8ClampedArray(4) };
					if (read - chunk.length >= header) continue;
					let resumed = await job.header(
						{ format: "lead", width: 1, height: 1, alpha: true },
						image,
					);
					if (isFailure(resumed)) return resumed;
				}
				return success(undefined);
			});
		},
	};
}

/** Resolves after pending reads have had a chance to run. */
function tick(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("Images.decode of a stream", () => {
	test("replays every byte in order across 1-byte chunks", async () => {
		let codec = fakeCodec("gamma", 0xcc);
		let bytes = file(0xcc, 300);
		unwrap(await new Images([ALPHA, codec]).decode(source(bytes, 1).stream).image());
		expect(codec.received[0]).toEqual(bytes);
	});

	test("replays chunks that straddle the sniffing window and files shorter than it", async () => {
		let codec = fakeCodec("gamma", 0xcc);
		let images = new Images([codec]);
		let long = file(0xcc, 101);
		let short = file(0xcc, 5);
		unwrap(await images.decode(source(long, 7).stream).image());
		unwrap(await images.decode(source(short, 2).stream).image());
		expect(codec.received).toEqual([long, short]);
	});

	test("reads nothing until a reader is called, then reads the first 32 bytes to sniff", async () => {
		let { stream, state } = source(file(0x01, 1000), 1);
		let decode = new Images([ALPHA]).decode(stream);
		await tick();
		expect(state.offset).toBe(0);
		let result = await decode.info();
		expect(isFailure(result) && result.error.code).toBe("format");
		expect(state.offset).toBe(32);
		expect(state.cancelled).toBe(true);
	});

	test("hands the codec the budget and a signal", async () => {
		let codec = fakeCodec("gamma", 0xcc);
		unwrap(await new Images([codec]).decode(source(file(0xcc, 40)).stream, { budget: 3 }).image());
		expect(codec.options[0]?.budget).toBe(3);
		expect(codec.options[0]?.signal).toBeInstanceOf(AbortSignal);
	});

	test("info() alone pauses the codec after the header, then image() resumes it", async () => {
		let { stream, state } = source(file(0xcc, 1000), 1);
		let decode = new Images([headerFirstCodec(40)]).decode(stream);
		expect(unwrap(await decode.info()).format).toBe("lead");
		await tick();
		expect(state.offset).toBe(40);
		expect(state.cancelled).toBe(false);
		expect(unwrap(await decode.image()).width).toBe(1);
		expect(state.offset).toBe(1000);
	});

	test("an abort while the codec is paused after the header cancels the source", async () => {
		let controller = new AbortController();
		let reason = new Error("navigated away");
		let { stream, state } = source(file(0xcc, 1000), 1);
		let decode = new Images([headerFirstCodec(40)]).decode(stream, { signal: controller.signal });
		unwrap(await decode.info());
		controller.abort(reason);
		await tick();
		expect(state.reason).toBe(reason);
		let result = await decode.image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});

	test("bands come from the claiming codec", async () => {
		let decode = new Images([ALPHA]).decode(source(file(0xaa, 40), 3).stream);
		let bands = [];
		for await (let band of decode.bands()) bands.push(band);
		expect(bands).toHaveLength(1);
		expect(bands[0]?.data[0]).toBe(0xaa);
	});

	test("a source that errors fails with truncated", async () => {
		let cause = new Error("connection reset");
		let stream = new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(Uint8Array.of(0xaa));
				controller.error(cause);
			},
		});
		let result = await new Images([ALPHA]).decode(stream).info();
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error.code).toBe("truncated");
		expect(result.error.cause).toBe(cause);
	});
});

describe("Images.decode aborts", () => {
	let reason = new Error("navigated away");

	/** Asserts `result` is an `"aborted"` failure carrying `reason`. */
	function expectAborted(result: Result<unknown, ImageError>): void {
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error.code).toBe("aborted");
		expect(result.error.cause).toBe(reason);
	}

	test("an aborted signal cancels the source before reading it", async () => {
		let { stream, state } = source(file(0xaa, 64));
		let decode = new Images([ALPHA]).decode(stream, { signal: AbortSignal.abort(reason) });
		expectAborted(await decode.info());
		expectAborted(await decode.image());
		expect(state.offset).toBe(0);
		expect(state.reason).toBe(reason);
	});

	test("an abort or a disposal before any reader cancels the source", async () => {
		let controller = new AbortController();
		let aborted = source(file(0xaa, 64));
		let decode = new Images([ALPHA]).decode(aborted.stream, { signal: controller.signal });
		controller.abort(reason);
		await tick();
		expect(aborted.state.reason).toBe(reason);
		expectAborted(await decode.image());
		let disposed = source(file(0xaa, 64));
		await new Images([ALPHA]).decode(disposed.stream)[Symbol.asyncDispose]();
		await tick();
		expect(disposed.state.cancelled).toBe(true);
		expect(disposed.state.offset).toBe(0);
	});

	test("an abort while sniffing cancels the stalled source", async () => {
		let controller = new AbortController();
		let { stream, state } = source(file(0xaa, 64), 1, 10);
		let pending = new Images([ALPHA]).decode(stream, { signal: controller.signal }).image();
		await tick();
		controller.abort(reason);
		expectAborted(await pending);
		expect(state.offset).toBe(10);
		expect(state.reason).toBe(reason);
	});

	test("an abort while the codec reads cancels the source through the replay", async () => {
		let controller = new AbortController();
		let { stream, state } = source(file(0xaa, 100), 1, 50);
		let decode = new Images([ALPHA]).decode(stream, { signal: controller.signal });
		let pending = decode.image();
		await tick();
		controller.abort(reason);
		let result = await pending;
		expectAborted(result);
		expect(isFailure(result) && result.error.format).toBe("alpha");
		await tick();
		expect(state.reason).toBe(reason);
	});

	test("an abort after the decode resolved changes nothing", async () => {
		let controller = new AbortController();
		let decode = new Images([ALPHA]).decode(source(file(0xaa, 40)).stream, {
			signal: controller.signal,
		});
		let image = unwrap(await decode.image());
		controller.abort(reason);
		expect(unwrap(await decode.image())).toBe(image);
	});
});

describe("Images.decode of other inputs, iteration, disposal and events", () => {
	test("an ArrayBuffer, a Blob and an async iterable are sniffed like bytes", async () => {
		let images = new Images([ALPHA, BETA]);
		let bytes = file(0xbb, 40);
		async function* chunks(): AsyncGenerator<Uint8Array> {
			for (let index = 0; index < bytes.length; index += 7) yield bytes.slice(index, index + 7);
		}
		for (let input of [bytes.slice().buffer as ArrayBuffer, new Blob([bytes.slice()]), chunks()]) {
			let image = unwrap(await images.decode(input).image());
			expect(image.data[0]).toBe(0xbb);
		}
	});

	test("for await iterates a sniffed stream's bands", async () => {
		let decode = new Images([ALPHA]).decode(source(file(0xaa, 40), 3).stream);
		let bands = [];
		for await (let band of decode) bands.push(band);
		expect(bands).toHaveLength(1);
		expect(bands[0]?.data[0]).toBe(0xaa);
	});

	test("await using releases a sniffed decode paused after its header", async () => {
		let { stream, state } = source(file(0xcc, 1000), 1);
		let decode = new Images([headerFirstCodec(40)]).decode(stream);
		{
			await using paused = decode;
			unwrap(await paused.info());
		}
		await tick();
		expect(state.cancelled).toBe(true);
		expect(state.reason).toMatchObject({ name: "AbortError" });
		let result = await decode.image();
		expect(isFailure(result) && result.error.code).toBe("aborted");
	});

	test("the claiming codec's events are dispatched on the sniffed decode", async () => {
		let decode = new Images([ALPHA]).decode(source(file(0xaa, 40), 3).stream);
		let types: string[] = [];
		for (let type of ["header", "progress", "load", "error"] as const) {
			decode.addEventListener(type, (event: Event) => types.push(event.type));
		}
		unwrap(await decode.image());
		expect(types).toEqual(["header", "progress", "load"]);
	});

	test("unclaimed stream input dispatches error once", async () => {
		let decode = new Images([ALPHA]).decode(source(file(0x00, 40), 3).stream);
		let errors: ImageError[] = [];
		decode.addEventListener("error", (event) => errors.push(event.error));
		await decode.info();
		await decode.image();
		expect(errors).toHaveLength(1);
		expect(errors[0]?.code).toBe("format");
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
