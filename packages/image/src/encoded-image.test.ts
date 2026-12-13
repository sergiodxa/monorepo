/**
 * Tests for `EncodedImage` with a toy encoder: readers repeat in any order and the work
 * runs once, a decode still in progress encodes band by band, an abort or an invalid source
 * fails every reader, and failures reach every reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Image } from "./image.js";

import { DecodedImage, decoded } from "./decoded-image.js";
import { EncodedImage } from "./encoded-image.js";
import { ImageError } from "./image.js";

/** Writes the width and height, then one chunk per band, mirroring the source's bands. */
async function toyEncoder(job: EncodedImage.Job): Promise<Result<void, ImageError>> {
	let info = await job.info();
	if (isFailure(info)) return info;
	job.write(Uint8Array.of(info.data.width, info.data.height));
	try {
		for await (let band of job.bands()) job.write(Uint8Array.from(band.data));
	} catch (error) {
		if (error instanceof ImageError) return failure(error);
		throw error;
	}
	return success(undefined);
}

/** A 2×2 image whose bytes count up. */
function image(): Image {
	return { width: 2, height: 2, data: Uint8ClampedArray.from({ length: 16 }, (_, i) => i) };
}

/** The toy file for {@link image}. */
const EXPECTED = Uint8Array.of(2, 2, ...Array.from({ length: 16 }, (_, i) => i));

/** A toy encode of `source`, counting how many times the encoder ran. */
function toy(source: Image | DecodedImage, signal?: AbortSignal) {
	let runs = { count: 0 };
	let encoded = new EncodedImage("toy", source, { signal }, (job) => {
		runs.count += 1;
		return toyEncoder(job);
	});
	return { encoded, runs };
}

/** Every byte of `stream`, joined. */
async function drain(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
	let parts: number[] = [];
	for await (let chunk of stream) parts.push(...chunk);
	return Uint8Array.from(parts);
}

/**
 * A decode that publishes its header and first row, then waits for `release()` before the
 * second, so a test can act while it is half done. `state.aborted` records its abort.
 */
function slowDecode() {
	let state = { aborted: false, release: () => undefined as void };
	let gate = new Promise<void>((resolve) => {
		state.release = resolve;
	});
	let source = new DecodedImage("slow", undefined, undefined, async (job) => {
		let pixels = image();
		let resumed = await job.header({ format: "slow", width: 2, height: 2, alpha: true }, pixels);
		if (isFailure(resumed)) return resumed;
		job.rows(1);
		job.signal.addEventListener("abort", () => {
			state.aborted = true;
		});
		await gate;
		job.rows(2);
		return success(undefined);
	});
	return { source, state };
}

describe("EncodedImage", () => {
	test("the constructor returns an EncodedImage instance", () => {
		expect(toy(image()).encoded).toBeInstanceOf(EncodedImage);
	});

	test("a source shaped like a DecodedImage from another copy encodes as a decode", async () => {
		let inner = decoded(image());
		let foreign = {
			info: () => inner.info(),
			bands: () => inner.bands(),
			image: () => inner.image(),
		} as unknown as DecodedImage;
		let { encoded } = toy(foreign);
		expect(unwrap(await encoded.bytes())).toEqual(EXPECTED);
	});

	test("bytes() and stream() read the same file, any number of times", async () => {
		let { encoded, runs } = toy(image());
		let first = await drain(encoded.stream());
		let bytes = unwrap(await encoded.bytes());
		expect(first).toEqual(EXPECTED);
		expect(bytes).toEqual(EXPECTED);
		expect(unwrap(await encoded.bytes())).toBe(bytes);
		expect(await drain(encoded.stream())).toEqual(EXPECTED);
		expect(runs.count).toBe(1);
	});

	test("a decode in progress encodes as its rows arrive", async () => {
		let { source, state } = slowDecode();
		let { encoded } = toy(source);
		let reader = encoded.stream().getReader();
		expect((await reader.read()).value).toEqual(Uint8Array.of(2, 2));
		expect((await reader.read()).value).toEqual(Uint8Array.from(image().data.subarray(0, 8)));
		state.release();
		expect((await reader.read()).value).toEqual(Uint8Array.from(image().data.subarray(8)));
		expect((await reader.read()).done).toBe(true);
	});

	test("an encoder failure reaches every reader", async () => {
		let error = new ImageError("toy", "unsupported", "Too wide");
		let encoded = new EncodedImage("toy", image(), undefined, async (job) => {
			job.write(Uint8Array.of(1));
			return failure(error);
		});
		let result = await encoded.bytes();
		expect(isFailure(result) && result.error).toBe(error);
		await expect(drain(encoded.stream())).rejects.toBe(error);
	});

	test("a source decode's failure becomes the encode's", async () => {
		let { encoded } = toy(decoded({ width: 1, height: 1, data: new Uint8ClampedArray(3) }));
		let result = await encoded.bytes();
		expect(isFailure(result) && result.error.code).toBe("corrupt");
	});

	test("an encoder that throws fails with corrupt", async () => {
		let encoded = new EncodedImage("toy", image(), undefined, () => {
			throw new Error("bug");
		});
		let result = await encoded.bytes();
		expect(isFailure(result) && result.error.code).toBe("corrupt");
	});
});

describe("EncodedImage aborts", () => {
	let reason = new Error("client went away");

	test("an already-aborted signal fails every reader without running", async () => {
		let { encoded, runs } = toy(image(), AbortSignal.abort(reason));
		let result = await encoded.bytes();
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error.code).toBe("aborted");
		expect(result.error.cause).toBe(reason);
		await expect(drain(encoded.stream())).rejects.toMatchObject({ code: "aborted" });
		expect(runs.count).toBe(0);
	});

	test("an abort mid-encode fails the readers and aborts the decode feeding it", async () => {
		let controller = new AbortController();
		let { source, state } = slowDecode();
		let { encoded } = toy(source, controller.signal);
		let reader = encoded.stream().getReader();
		await reader.read();
		await reader.read();
		controller.abort(reason);
		await expect(reader.read()).rejects.toMatchObject({ code: "aborted", cause: reason });
		expect(state.aborted).toBe(true);
		let decodedResult = await source.image();
		expect(isFailure(decodedResult) && decodedResult.error.cause).toBe(reason);
	});

	test("an abort after the encode finished changes nothing", async () => {
		let controller = new AbortController();
		let { encoded } = toy(image(), controller.signal);
		let bytes = unwrap(await encoded.bytes());
		controller.abort(reason);
		expect(unwrap(await encoded.bytes())).toBe(bytes);
	});
});

describe("EncodedImage validation", () => {
	test.each([
		["width", { width: 0, height: 2, data: new Uint8ClampedArray(0) }],
		["width", { width: 1.5, height: 2, data: new Uint8ClampedArray(12) }],
		["height", { width: 2, height: -1, data: new Uint8ClampedArray(0) }],
		["height", { width: 2, height: Number.NaN, data: new Uint8ClampedArray(0) }],
		["data", { width: 1, height: 1, data: new Uint8Array(4) }],
		["data", { width: 2, height: 2, data: new Uint8ClampedArray(15) }],
	])("an image with an invalid %s fails every reader without running", async (field, source) => {
		let { encoded, runs } = toy(source as unknown as Image);
		expect(encoded).toBeInstanceOf(EncodedImage);
		let result = await encoded.bytes();
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error).toBeInstanceOf(ImageError);
		expect(result.error).toMatchObject({ format: "toy", code: "corrupt" });
		expect(result.error.message).toContain(field);
		await expect(drain(encoded.stream())).rejects.toBe(result.error);
		expect(runs.count).toBe(0);
	});

	test("a source that is not an object fails every reader", async () => {
		let { encoded, runs } = toy(null as unknown as Image);
		let result = await encoded.bytes();
		expect(isFailure(result) && result.error.code).toBe("corrupt");
		expect(runs.count).toBe(0);
	});

	test("a decode whose header declares an invalid size fails without running", async () => {
		let foreign = {
			info: async () => success({ format: "odd", width: 3, height: 0, alpha: false }),
			bands: () => new ReadableStream(),
			image: async () => failure(new ImageError("odd", "corrupt", "No pixels")),
		} as unknown as DecodedImage;
		let { encoded, runs } = toy(foreign);
		let result = await encoded.bytes();
		if (!isFailure(result)) throw new Error("Expected a failure");
		expect(result.error).toMatchObject({ format: "toy", code: "corrupt" });
		expect(result.error.message).toContain("height");
		await expect(drain(encoded.stream())).rejects.toBe(result.error);
		expect(runs.count).toBe(0);
	});
});
