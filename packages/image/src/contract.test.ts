import { Readable } from "node:stream";

/**
 * Seeded property tests of the decode contract every codec shares, run on a toy format
 * through `DecodedImage` and through `Images` sniffing: every input kind, chunked at random,
 * every mix of readers, and aborts or disposal at each stage, checked for agreeing readers,
 * events in order, a released input and no unhandled rejection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import type { Image, ImageBand, ImageCodec, ImageInfo } from "./image.js";

import { DecodedImage } from "./decoded-image.js";
import { ImageError } from "./image.js";
import { Images } from "./images.js";
import { createSlicer } from "./slicer.js";

/** The toy format's first byte. */
const MAGIC = 0x77;

/** Rejections no code handled while the suite ran; any one fails it. */
const UNHANDLED: unknown[] = [];

/** Records a rejection nobody handled. */
function onUnhandled(reason: unknown) {
	UNHANDLED.push(reason);
}

beforeAll(() => {
	process.on("unhandledRejection", onUnhandled);
});

afterAll(() => {
	process.off("unhandledRejection", onUnhandled);
});

/** A deterministic generator of integers below `bound`, so a failing case can be replayed. */
function createRandom(seed: number) {
	let state = seed >>> 0;
	return (bound: number) => {
		state = (Math.imul(state, 1103515245) + 12345) >>> 0;
		return Math.floor((state / 2 ** 32) * bound);
	};
}

/** A toy file: the magic byte, width, height, then RGBA rows whose bytes count up. */
function toyFile(width: number, height: number): Uint8Array {
	let pixels = Array.from({ length: width * height * 4 }, (_, index) => (index * 7) % 251);
	return Uint8Array.of(MAGIC, width, height, ...pixels);
}

/**
 * Decodes the toy format from `job.input` as bytes arrive: the header after three bytes, then
 * each row once its bytes are in, asking the slicer after every row.
 */
async function toyDecoder(job: DecodedImage.Job): Promise<Result<void, ImageError>> {
	let slicer = createSlicer("toy", { signal: job.signal, budget: job.budget, pixelsPerMs: 1 });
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

/** The toy format as a codec, for `Images`. */
const TOY: ImageCodec = {
	format: "toy",
	mimeType: "image/x-toy",
	extensions: ["toy"],
	sniff: (bytes) => bytes[0] === MAGIC,
	probe: (): Result<ImageInfo, ImageError> =>
		failure(new ImageError("toy", "unsupported", "The toy codec does not probe")),
	decode: (input, options) => new DecodedImage("toy", input, options, toyDecoder),
};

/** How far the source of one case was read, and whether it was released. */
interface Tracking {
	/** Chunks handed to the decode so far. */
	pulled: number;
	/** The source was read to its end. */
	finished: boolean;
	/** The source was cancelled, returned or destroyed. */
	released: boolean;
	/** Called after every chunk is handed over, for a stop partway through the input. */
	onPull?: () => void;
}

/** `bytes` cut into chunks of random sizes, empty ones included. */
function chunksOf(bytes: Uint8Array, random: (bound: number) => number): Uint8Array[] {
	let chunks: Uint8Array[] = [];
	let largest = 1 + random(12);
	let offset = 0;
	while (offset < bytes.length) {
		let size = random(6) === 0 ? 0 : 1 + random(largest);
		chunks.push(bytes.slice(offset, offset + size));
		offset += size;
	}
	return chunks;
}

/** The input kinds a decode accepts, each serving `bytes` and recording how it was read. */
const INPUTS = ["bytes", "buffer", "blob", "stream", "iterable", "node"] as const;

/** An input of `kind` serving `bytes`, with the tracking a test asserts on. */
function createInput(
	kind: (typeof INPUTS)[number],
	bytes: Uint8Array,
	random: (bound: number) => number,
): { input: DecodedImage.Input; tracking: Tracking | undefined } {
	if (kind === "bytes") return { input: bytes, tracking: undefined };
	if (kind === "buffer") return { input: bytes.slice().buffer, tracking: undefined };
	if (kind === "blob") return { input: new Blob([bytes.slice()]), tracking: undefined };
	let chunks = chunksOf(bytes, random);
	let tracking: Tracking = { pulled: 0, finished: false, released: false };
	if (kind === "stream") {
		let stream = new ReadableStream<Uint8Array>(
			{
				pull(controller) {
					let chunk = chunks[tracking.pulled];
					if (!chunk) {
						tracking.finished = true;
						return controller.close();
					}
					tracking.pulled += 1;
					controller.enqueue(chunk);
					tracking.onPull?.();
				},
				cancel() {
					tracking.released = true;
				},
			},
			{ highWaterMark: 0 },
		);
		return { input: stream, tracking };
	}
	if (kind === "iterable") {
		let iterator: AsyncIterableIterator<Uint8Array> = {
			async next() {
				let chunk = chunks[tracking.pulled];
				if (!chunk) {
					tracking.finished = true;
					return { done: true, value: undefined };
				}
				tracking.pulled += 1;
				tracking.onPull?.();
				return { done: false, value: chunk };
			},
			async return() {
				tracking.released = true;
				return { done: true, value: undefined };
			},
			[Symbol.asyncIterator]: () => iterator,
		};
		return { input: iterator, tracking };
	}
	let node = Readable.from(
		(function* () {
			for (let chunk of chunks) {
				tracking.pulled += 1;
				tracking.onPull?.();
				yield chunk;
			}
			tracking.finished = true;
		})(),
		{ objectMode: true, highWaterMark: 1 },
	);
	node.on("close", () => {
		if (!tracking.finished) tracking.released = true;
	});
	return { input: node, tracking };
}

/** Where a case stops its decode: never, or by abort or disposal at one stage of the work. */
const STOPS = ["none", "before", "header", "paused", "bands", "loaded"] as const;

/** The reader mixes a case uses. */
const READERS = ["info-image", "bands-twice", "image-bands", "for-await-twice", "info"] as const;

/** Every event a decode dispatched, in order, by type. */
function recordEvents(decode: DecodedImage, signal: AbortSignal): string[] {
	let events: string[] = [];
	for (let type of ["header", "progress", "load", "error"] as const) {
		decode.addEventListener(type, () => events.push(type), { signal });
	}
	return events;
}

/** Why the events break their order, or `undefined` when they keep it. */
function eventProblem(events: string[], listened: boolean): string | undefined {
	if (!listened) return undefined;
	let ends = events.filter((type) => type === "load" || type === "error");
	if (ends.length > 1) return `ended twice: ${events.join(",")}`;
	let end = events.findIndex((type) => type === "load" || type === "error");
	if (end >= 0 && end < events.length - 1) return `events after the end: ${events.join(",")}`;
	let header = events.indexOf("header");
	if (events.lastIndexOf("header") !== header) return `header twice: ${events.join(",")}`;
	if (events.includes("progress") && (header < 0 || events.indexOf("progress") < header)) {
		return `progress before the header: ${events.join(",")}`;
	}
	if (events.includes("load") && header < 0) return `load without a header: ${events.join(",")}`;
	return undefined;
}

/** Every band of `stream`, or the error it rejected with. */
async function collect(stream: AsyncIterable<ImageBand>): Promise<unknown> {
	let bands: ImageBand[] = [];
	try {
		for await (let band of stream) bands.push(band);
	} catch (error) {
		return error;
	}
	return bands;
}

/** Resolves after pending callbacks and one macrotask have run. */
function tick(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

/** Bands joined into one buffer, or `undefined` when they do not start at row 0 and touch. */
function joinBands(bands: ImageBand[]): Uint8ClampedArray | undefined {
	let parts: number[] = [];
	let y = 0;
	for (let band of bands) {
		if (band.y !== y) return undefined;
		y += band.height;
		parts.push(...band.data);
	}
	return Uint8ClampedArray.from(parts);
}

/** One case's outcome: what each reader resolved to, for comparing them. */
type Outcome = { pixels: Uint8ClampedArray } | { code: ImageError.Code } | { other: unknown };

/** A reader's result as an {@link Outcome}. */
function outcomeOf(value: unknown): Outcome {
	if (Array.isArray(value)) {
		let pixels = joinBands(value as ImageBand[]);
		return pixels ? { pixels } : { other: "bands out of order" };
	}
	if (value instanceof ImageError) return { code: value.code };
	let result = value as Result<Image, Error>;
	if (typeof result === "object" && result !== null && "status" in result) {
		if (!isFailure(result)) return { pixels: Uint8ClampedArray.from(result.data.data) };
		if (result.error instanceof ImageError) return { code: result.error.code };
	}
	return { other: value };
}

/**
 * What every finished reader of `file` resolves to: a cut file is truncated, and a wrong magic
 * byte is corrupt to the toy codec and unclaimed, so `"format"`, when sniffed.
 */
function expectedOutcome(file: Uint8Array, flaw: number, sniffed: boolean): Outcome {
	if (flaw === 0) return { code: "truncated" };
	if (flaw === 1) return { code: sniffed ? "format" : "corrupt" };
	return { pixels: Uint8ClampedArray.from(file.subarray(3)) };
}

/** Runs one generated case and returns what broke, or `undefined`. */
async function runCase(random: (bound: number) => number, sniffed: boolean) {
	let width = 1 + random(4);
	let height = 1 + random(5);
	let file = toyFile(width, height);
	let flaw = random(6);
	if (flaw === 0) file = file.slice(0, 3 + random(file.length - 3));
	if (flaw === 1) file = Uint8Array.of(MAGIC + 1, ...file.subarray(1));
	let kind = INPUTS[random(INPUTS.length)] as (typeof INPUTS)[number];
	let { input, tracking } = createInput(kind, file, random);
	let stop = STOPS[random(STOPS.length)] as (typeof STOPS)[number];
	let readers = READERS[random(READERS.length)] as (typeof READERS)[number];
	let dispose = random(2) === 0;
	let controller = new AbortController();
	let options = { signal: controller.signal, budget: random(3) === 0 ? 0 : 1000 };
	let decode = sniffed ? new Images([TOY]).decode(input, options) : TOY.decode(input, options);
	let listening = new AbortController();
	let listened = random(4) !== 0;
	let events = listened ? recordEvents(decode, listening.signal) : [];
	let stopped = false;
	let halt = async () => {
		if (stopped) return;
		stopped = true;
		if (dispose) await decode[Symbol.asyncDispose]();
		else controller.abort(new Error("stop"));
	};
	let label = `${sniffed ? "sniffed" : "direct"} ${kind} ${width}x${height} flaw ${flaw} stop ${stop} ${dispose ? "dispose" : "abort"} ${readers}`;
	if (stop === "before") await halt();
	if (stop === "header" && tracking) {
		let at = random(3);
		tracking.onPull = () => {
			if (tracking.pulled > at) void halt();
		};
	}
	let results: Array<Promise<unknown>> = [];
	if (readers === "info-image" || readers === "info") {
		let info = decode.info();
		if (stop === "paused") {
			await info;
			await halt();
		}
		if (readers === "info-image") results.push(decode.image());
		let infoResult = await info;
		if (isFailure(infoResult) && !(infoResult.error instanceof ImageError)) {
			return `${label}: info failed without an ImageError`;
		}
	} else if (readers === "bands-twice") {
		let first = decode.bands().getReader();
		let firstBand = await first.read().then(
			(value) => value,
			(error: unknown) => error,
		);
		if (stop === "bands" || stop === "paused") await halt();
		results.push(
			(async () => {
				if (firstBand instanceof Error || (firstBand as { done: boolean }).done) {
					first.releaseLock();
					return firstBand instanceof Error ? firstBand : [];
				}
				let rest = await collect({
					[Symbol.asyncIterator]: () => ({
						next: () => first.read() as Promise<IteratorResult<ImageBand>>,
					}),
				});
				if (!Array.isArray(rest)) return rest;
				return [(firstBand as ReadableStreamReadResult<ImageBand>).value, ...rest];
			})(),
		);
		results.push(collect(decode.bands()));
	} else if (readers === "image-bands") {
		results.push(decode.image(), collect(decode.bands()));
		if (stop === "bands" || stop === "paused") {
			await tick();
			await halt();
		}
	} else {
		results.push(collect(decode));
		if (stop === "bands" || stop === "paused") await halt();
		results.push(collect(decode));
	}
	let outcomes = (await Promise.all(results)).map(outcomeOf);
	let afterwards = outcomeOf(await decode.image());
	if (stop === "loaded") {
		await halt();
		let again = outcomeOf(await decode.image());
		if (JSON.stringify(again) !== JSON.stringify(afterwards)) {
			return `${label}: a stop after the outcome changed it`;
		}
	}
	await decode[Symbol.asyncDispose]();
	listening.abort();
	for (let round = 0; round < 3; round++) await tick();
	for (let outcome of outcomes) {
		if ("other" in outcome) return `${label}: a reader resolved to ${String(outcome.other)}`;
	}
	let expected = expectedOutcome(file, flaw, sniffed);
	let all = readers === "info" ? [afterwards] : [...outcomes, afterwards];
	let finished = all.filter((outcome) => !("code" in outcome && outcome.code === "aborted"));
	if (!stopped || stop === "loaded") {
		if (finished.length !== all.length) return `${label}: aborted without a stop`;
	}
	for (let outcome of finished) {
		if (JSON.stringify(outcome) !== JSON.stringify(expected)) {
			return `${label}: resolved to ${JSON.stringify(outcome).slice(0, 80)}, expected ${JSON.stringify(expected).slice(0, 80)}`;
		}
	}
	let problem = eventProblem(events, listened);
	if (problem) return `${label}: ${problem}`;
	let ended = events.filter((type) => type === "load" || type === "error").length;
	if (listened && ended !== 1) return `${label}: ${ended} load or error events`;
	if (tracking && !tracking.finished && !tracking.released) {
		return `${label}: the input was neither read to its end nor released ${JSON.stringify(tracking)}`;
	}
	return undefined;
}

describe("decode contract", () => {
	test.each([
		["DecodedImage", false],
		["Images.decode", true],
	])(
		"%s keeps its readers, events and input release under random inputs and stops",
		async (_name, sniffed) => {
			let problems: string[] = [];
			for (let seed of [1, 2, 3]) {
				let random = createRandom(seed * 7919 + (sniffed ? 1 : 0));
				for (let index = 0; index < 70; index++) {
					let found = await runCase(random, sniffed);
					if (found) problems.push(`seed ${seed} case ${index}: ${found}`);
				}
			}
			expect(problems.slice(0, 10)).toEqual([]);
			expect(UNHANDLED).toEqual([]);
		},
		60_000,
	);
});
