import { readdir, readFile } from "node:fs/promises";

/**
 * Seeded fuzzing of `decode`: fixtures with flipped bits, cut ends, lying RIFF and chunk sizes,
 * shuffled chunks and forged dimensions, read whole or as streams in random chunks, through
 * every reader and with aborts at random points. Each run must settle to pixels or an ImageError.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageBand } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { probe } from "./codec.js";
import { decode } from "./decode.js";

/** Milliseconds one case may take before it counts as a hang. */
const CASE_LIMIT_MS = 3000;

/** The codes a WebP decode may fail with, `"aborted"` only when the case aborted. */
const CODES = new Set(["format", "truncated", "corrupt", "unsupported", "aborted"]);

/** A deterministic generator of integers below `bound`, so a failing case can be replayed. */
function createRandom(seed: number) {
	let state = seed >>> 0;
	return (bound: number) => {
		state = (Math.imul(state, 1103515245) + 12345) >>> 0;
		return Math.floor((state / 2 ** 32) * bound);
	};
}

/** Every `.webp` fixture's bytes. */
async function fixtures(): Promise<Uint8Array[]> {
	let directory = new URL("./fixtures/", import.meta.url);
	let names = (await readdir(directory)).filter((name) => name.endsWith(".webp")).sort();
	return await Promise.all(
		names.map(async (name) => new Uint8Array(await readFile(new URL(name, directory)))),
	);
}

/** Offsets and sizes of the chunks whose headers fit in `bytes`. */
function chunkHeaders(bytes: Uint8Array): Array<{ offset: number; size: number }> {
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let headers = [];
	let offset = 12;
	while (offset + 8 <= bytes.length) {
		let size = view.getUint32(offset + 4, true);
		headers.push({ offset, size });
		offset += 8 + size + (size & 1);
	}
	return headers;
}

/** Writes a little-endian word when it fits. */
function setWord(bytes: Uint8Array, offset: number, value: number) {
	if (offset + 4 > bytes.length) return;
	new DataView(bytes.buffer, bytes.byteOffset).setUint32(offset, value >>> 0, true);
}

/** `bytes` with its complete chunks shuffled, one maybe repeated or dropped, sizes rewritten. */
function shuffleChunks(bytes: Uint8Array, random: (bound: number) => number): Uint8Array {
	let parts: Uint8Array[] = chunkHeaders(bytes)
		.filter(({ offset, size }) => offset + 8 + size <= bytes.length)
		.map(({ offset, size }) => bytes.slice(offset, offset + 8 + size + (size & 1)));
	for (let index = parts.length - 1; index > 0; index--) {
		let other = random(index + 1);
		[parts[index], parts[other]] = [parts[other] as Uint8Array, parts[index] as Uint8Array];
	}
	if (parts.length > 0 && random(3) === 0) parts.push(parts[random(parts.length)] as Uint8Array);
	if (parts.length > 0 && random(3) === 0) parts.splice(random(parts.length), 1);
	let out = new Uint8Array(12 + parts.reduce((total, part) => total + part.length, 0));
	out.set(bytes.subarray(0, 12));
	let offset = 12;
	for (let part of parts) {
		out.set(part, offset);
		offset += part.length;
	}
	setWord(out, 4, out.length - 8);
	return out;
}

/** `bytes` with every image header it holds claiming the largest dimensions it can name. */
function forgeDimensions(bytes: Uint8Array, random: (bound: number) => number): Uint8Array {
	for (let { offset, size } of chunkHeaders(bytes)) {
		let tag = String.fromCharCode(...bytes.subarray(offset, offset + 4));
		let at = offset + 8;
		if (tag === "VP8X" && size >= 10)
			bytes.set([0xff, 0xff, random(256), 0xff, 0xff, random(256)], at + 4);
		if (tag === "VP8 " && size >= 10)
			bytes.set([0xff, 0x3f | (random(4) << 6), 0xff, 0x3f], at + 6);
		if (tag === "VP8L" && size >= 5)
			bytes.set([0xff, 0xff, 0xff, (bytes[at + 4] ?? 0) | 0x0f], at + 1);
		if (tag === "ANMF" && size >= 16) bytes.set([0xff, 0xff, random(4)], at + 6);
	}
	return bytes;
}

/** One mutation of `original`, named for the failure message. */
function mutate(
	original: Uint8Array,
	random: (bound: number) => number,
): { kind: string; bytes: Uint8Array } {
	let bytes = original.slice();
	switch (random(8)) {
		case 0: {
			for (let flips = 1 + random(8); flips > 0; flips--) {
				let index = random(bytes.length);
				bytes[index] = (bytes[index] as number) ^ (1 << random(8));
			}
			return { kind: "bit flips", bytes };
		}
		case 1:
			return { kind: "truncation", bytes: bytes.slice(0, random(bytes.length)) };
		case 2: {
			let lies = [0, 4, 11, 12, bytes.length - 9, bytes.length + 100, 0xffffffff];
			setWord(bytes, 4, lies[random(lies.length)] as number);
			return { kind: "RIFF size lie", bytes };
		}
		case 3: {
			let headers = chunkHeaders(bytes);
			let header = headers[random(headers.length)];
			let lies = [0, 1, 5, 9, random(bytes.length), 0xffffffff, 0x7ffffff7];
			if (header) setWord(bytes, header.offset + 4, lies[random(lies.length)] as number);
			return { kind: "chunk size lie", bytes };
		}
		case 4:
			return { kind: "chunk shuffle", bytes: shuffleChunks(bytes, random) };
		case 5:
			return { kind: "forged dimensions", bytes: forgeDimensions(bytes, random) };
		case 6: {
			let start = 12 + random(Math.max(1, Math.min(48, bytes.length - 12)));
			for (let writes = 1 + random(4); writes > 0; writes--) bytes[start + random(8)] = random(256);
			return { kind: "header bytes", bytes };
		}
		default: {
			let start = random(bytes.length);
			for (let index = 0; index < 1 + random(64) && start + index < bytes.length; index++) {
				bytes[start + index] = random(256);
			}
			return { kind: "smear", bytes };
		}
	}
}

/** A stream of `bytes` in random chunk sizes, empty chunks included, noting how it ended. */
function randomStream(bytes: Uint8Array, random: (bound: number) => number) {
	let state = { cancelled: false, finished: false };
	let offset = 0;
	let largest = 1 + random(600);
	let stream = new ReadableStream<Uint8Array>(
		{
			pull(controller) {
				if (offset >= bytes.length) {
					state.finished = true;
					return controller.close();
				}
				let size = random(10) === 0 ? 0 : 1 + random(largest);
				controller.enqueue(bytes.slice(offset, offset + size));
				offset += size;
			},
			cancel() {
				state.cancelled = true;
			},
		},
		{ highWaterMark: 0 },
	);
	return { stream, state };
}

/** `promise`, or `"hang"` once {@link CASE_LIMIT_MS} pass first. */
async function settled<T>(promise: Promise<T>): Promise<T | "hang"> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let limit = new Promise<"hang">((resolve) => {
		timer = setTimeout(() => resolve("hang"), CASE_LIMIT_MS);
	});
	let result = await Promise.race([promise, limit]);
	clearTimeout(timer);
	return result;
}

/** Why `result` breaks the decode contract, or `undefined` when it keeps it. */
function problem(result: Result<unknown, Error> | "hang", aborted: boolean): string | undefined {
	if (result === "hang") return "never settled";
	if (!isFailure(result)) return undefined;
	let error = result.error;
	if (!(error instanceof ImageError)) return `failed with ${String(error)}`;
	if (!CODES.has(error.code)) return `failed with code ${error.code}`;
	if (error.code === "aborted" && !aborted) return "aborted without an abort";
	if (error.message === "The decoder threw") return `threw ${String(error.cause)}`;
	return undefined;
}

/** Reads every band, then the image, recording a band stream that rejects with no ImageError. */
async function readBands(bands: ReadableStream<ImageBand>): Promise<string | undefined> {
	let reader = bands.getReader();
	while (true) {
		let next = await reader.read().then(
			(value) => value,
			(error: unknown) => (error instanceof ImageError ? undefined : String(error)),
		);
		if (next === undefined) return undefined;
		if (typeof next === "string") return `bands rejected with ${next}`;
		if (next.done) return undefined;
	}
}

/**
 * Decodes one mutant the way `mode` picks: `image()`, `info()` alone, `bands()` then `image()`,
 * every reader at once, or `image()` with an abort a few milliseconds or a microtask in.
 */
async function runCase(
	bytes: Uint8Array,
	mode: number,
	random: (bound: number) => number,
): Promise<string | undefined> {
	let streamed = random(2) === 0 ? randomStream(bytes, random) : undefined;
	let input = streamed?.stream ?? bytes;
	let controller = new AbortController();
	let aborts = mode >= 4;
	let decoded = decode(input, { signal: controller.signal, budget: random(2) === 0 ? 0 : 1 });
	if (mode === 4) setTimeout(() => controller.abort("stop"), random(3));
	if (mode === 5) queueMicrotask(() => controller.abort("stop"));
	if (mode === 1) return problem(await settled(decoded.info()), false);
	if (mode === 2) {
		let bands = await settled(readBands(decoded.bands()));
		if (bands === "hang") return "bands never settled";
		if (bands) return bands;
	}
	let results: Array<Promise<Result<unknown, ImageError>>> =
		mode === 3 ? [decoded.info(), decoded.image(), decoded.info()] : [decoded.image()];
	for (let result of results) {
		let found = problem(await settled(result), aborts);
		if (found) return found;
	}
	if (streamed && !streamed.state.finished && !streamed.state.cancelled) {
		return "the input stream was left neither read to its end nor cancelled";
	}
	return undefined;
}

describe("fuzz", () => {
	test("mutants settle to pixels or an ImageError through every reader and abort", async () => {
		let originals = await fixtures();
		let problems: string[] = [];
		for (let seed of [1, 2, 3]) {
			let random = createRandom(seed);
			for (let index = 0; index < 250; index++) {
				let original = originals[random(originals.length)] as Uint8Array;
				let { kind, bytes } = mutate(original, random);
				let label = `seed ${seed} case ${index} (${kind})`;
				let probed = probe(bytes);
				if (isFailure(probed) && !(probed.error instanceof ImageError)) {
					problems.push(`${label}: probe failed without an ImageError`);
				}
				let mode = kind === "forged dimensions" ? 1 : random(6);
				let found = await runCase(bytes, mode, random);
				if (found) problems.push(`${label}, mode ${mode}: ${found}`);
			}
		}
		expect(problems).toEqual([]);
	});

	test("an image decoded from any mutant has a buffer of its declared size", async () => {
		let originals = await fixtures();
		let random = createRandom(7);
		for (let index = 0; index < 200; index++) {
			let { kind, bytes } = mutate(originals[random(originals.length)] as Uint8Array, random);
			if (kind === "forged dimensions") continue;
			let result = await decode(bytes).image();
			if (isFailure(result)) continue;
			expect(result.data.data.length).toBe(result.data.width * result.data.height * 4);
		}
	});
});
