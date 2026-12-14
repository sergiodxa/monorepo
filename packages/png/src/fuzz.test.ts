/**
 * Seeded fuzzing of `decode` and `probe`: files with flipped bits, cut ends, shuffled and
 * repeated chunks and forged dimensions, CRCs often rewritten so the damage reaches the image
 * data, read whole and as streams in random chunks through every reader and with aborts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readdir, readFile } from "node:fs/promises";

import type { Image, ImageBand } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import platform from "#platform/zlib";

import type { ZlibPlatform } from "./platform/types.js";

import { SIGNATURE, writeChunk } from "./chunks.js";
import { probe } from "./codec.js";
import { crc32 } from "./crc.js";
import { decode } from "./decode.js";
import { encode } from "./encode.js";
import node from "./platform/zlib.node.js";
import web from "./platform/zlib.web.js";
import { deflate } from "./zlib.js";

/** Milliseconds one reader may take before it counts as a hang. */
const CASE_LIMIT_MS = 3000;

/** The codes a decode may fail with; `"aborted"` only when the case aborted. */
const CODES = new Set(["format", "truncated", "corrupt", "unsupported", "aborted"]);

/** A deterministic generator of integers below `bound`, so a failing case replays. */
function createRandom(seed: number): (bound: number) => number {
	let state = seed >>> 0;
	return (bound) => {
		state = (Math.imul(state, 1103515245) + 12345) >>> 0;
		return Math.floor((state / 2 ** 32) * bound);
	};
}

/** A 6×5 8-bit grayscale Adam7 file of distinct samples, so every pass holds rows. */
async function interlaced(): Promise<Uint8Array> {
	let passes = [
		[0, 0, 8, 8],
		[4, 0, 8, 8],
		[0, 4, 4, 8],
		[2, 0, 4, 4],
		[0, 2, 2, 4],
		[1, 0, 2, 2],
		[0, 1, 1, 2],
	];
	let rows: number[] = [];
	for (let [x0 = 0, y0 = 0, dx = 1, dy = 1] of passes) {
		for (let y = y0; y < 5; y += dy) {
			if (x0 >= 6) continue;
			rows.push(0);
			for (let x = x0; x < 6; x += dx) rows.push(y * 40 + x * 6);
		}
	}
	let header = new Uint8Array(13);
	new DataView(header.buffer).setUint32(0, 6);
	new DataView(header.buffer).setUint32(4, 5);
	header.set([8, 0, 0, 0, 1], 8);
	return Uint8Array.from([
		...SIGNATURE,
		...writeChunk("IHDR", header),
		...writeChunk("IDAT", await deflate(Uint8Array.from(rows))),
		...writeChunk("IEND", new Uint8Array(0)),
	]);
}

/** The fixtures, an Adam7 file and RGB and RGBA files from `encode`. */
async function originals(): Promise<Uint8Array[]> {
	let directory = new URL("./fixtures/", import.meta.url);
	let names = (await readdir(directory)).filter((name) => name.endsWith(".png")).sort();
	let files: Uint8Array[] = await Promise.all(
		names.map(async (name) => new Uint8Array(await readFile(new URL(name, directory)))),
	);
	let random = createRandom(99);
	for (let [width, height, alpha] of [
		[9, 7, 255],
		[17, 3, 128],
	] as const) {
		let data = Uint8ClampedArray.from({ length: width * height * 4 }, (_, index) =>
			index % 4 === 3 ? alpha : random(256),
		);
		let bytes = await encode({ width, height, data }).bytes();
		if (isSuccess(bytes)) files.push(bytes.data);
	}
	files.push(await interlaced());
	return files;
}

/** Offset and end of every complete chunk after the signature. */
function chunks(bytes: Uint8Array): Array<[number, number]> {
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let found: Array<[number, number]> = [];
	let offset = SIGNATURE.length;
	while (offset + 12 <= bytes.length) {
		let end = offset + 12 + view.getUint32(offset);
		if (end > bytes.length) break;
		found.push([offset, end]);
		offset = end;
	}
	return found;
}

/** `bytes` with every complete chunk's CRC rewritten to match its type and data. */
function fixCRCs(bytes: Uint8Array): Uint8Array {
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	for (let [start, end] of chunks(bytes)) {
		view.setUint32(end - 4, crc32(bytes.subarray(start + 4, end - 4)));
	}
	return bytes;
}

/** `parts` joined into one buffer. */
function join(parts: Uint8Array[]): Uint8Array {
	let joined = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
	let offset = 0;
	for (let part of parts) {
		joined.set(part, offset);
		offset += part.length;
	}
	return joined;
}

/** One mutation of `original`, named for the failure message. */
function mutate(
	original: Uint8Array,
	random: (bound: number) => number,
): { kind: string; bytes: Uint8Array } {
	let bytes: Uint8Array = original.slice();
	switch (random(7)) {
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
			let parts: Uint8Array[] = chunks(bytes).map(([start, end]) => bytes.subarray(start, end));
			let first = random(parts.length);
			let second = random(parts.length);
			[parts[first], parts[second]] = [parts[second] as Uint8Array, parts[first] as Uint8Array];
			if (random(2) === 0) parts.splice(random(parts.length), 0, parts[random(parts.length)]!);
			return { kind: "chunk shuffle", bytes: join([SIGNATURE, ...parts]) };
		}
		case 3: {
			let dimensions = [0, 1, 2 ** 14, 2 ** 16, 2 ** 31 - 1, 2 ** 32 - 1];
			let view = new DataView(bytes.buffer);
			if (bytes.length >= 24) view.setUint32(16 + 4 * random(2), dimensions[random(6)]!);
			return { kind: "forged dimensions", bytes };
		}
		case 4: {
			let [start, end] = chunks(bytes).find(
				([at]) => String.fromCharCode(...bytes.subarray(at + 4, at + 8)) === "IDAT",
			) ?? [0, 0];
			for (let writes = 1 + random(4); writes > 0 && end > start + 12; writes--) {
				bytes[start + 8 + random(end - start - 12)] = random(256);
			}
			return { kind: "image data", bytes };
		}
		case 5:
			bytes[SIGNATURE.length + 8 + random(13)] = random(256);
			return { kind: "IHDR field", bytes };
		default: {
			let start = random(bytes.length);
			for (let index = 0; index < 1 + random(32) && start + index < bytes.length; index++) {
				bytes[start + index] = random(256);
			}
			return { kind: "smear", bytes };
		}
	}
}

/** A stream of `bytes` in random chunk sizes, empty ones included, noting how it ended. */
function randomStream(bytes: Uint8Array, random: (bound: number) => number) {
	let state = { cancelled: false, finished: false };
	let offset = 0;
	let largest = 1 + random(300);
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
	if (error.format !== "png") return `failed as ${error.format}`;
	if (!CODES.has(error.code)) return `failed with code ${error.code}`;
	if (error.code === "aborted" && !aborted) return "aborted without an abort";
	if (error.message === "The decoder threw") return `threw ${String(error.cause)}`;
	return undefined;
}

/** Every band's pixels in order, or why the bands broke the contract. */
async function bandPixels(bands: ReadableStream<ImageBand>): Promise<number[] | string> {
	let data: number[] = [];
	let reader = bands.getReader();
	for (;;) {
		let next = await reader.read().then(
			(read) => ({ read }),
			(error: unknown) => ({ error }),
		);
		if ("error" in next) {
			return next.error instanceof ImageError ? data : `bands rejected ${String(next.error)}`;
		}
		if (next.read.done) return data;
		let band = next.read.value;
		if (band.y * band.width * 4 !== data.length) return "a band skipped rows";
		data.push(...band.data);
	}
}

/** Whether two decodes ended the same way: the same pixels, or both failed. */
function agree(a: Result<Image, ImageError>, b: Result<Image, ImageError>): boolean {
	if (isSuccess(a) && isSuccess(b)) {
		return (
			a.data.data.length === b.data.data.length &&
			a.data.data.every((value, index) => value === b.data.data[index])
		);
	}
	return isFailure(a) && isFailure(b);
}

/** Decodes one mutant every way, returning the first broken promise found. */
async function runCase(
	bytes: Uint8Array,
	random: (bound: number) => number,
): Promise<string | undefined> {
	let whole = await settled(decode(bytes).image());
	let found = problem(whole, false);
	if (found || whole === "hang") return `whole: ${found}`;

	let streamed = randomStream(bytes, random);
	let fromStream = await settled(decode(streamed.stream, { budget: random(2) }).image());
	found = problem(fromStream, false);
	if (found || fromStream === "hang") return `stream: ${found}`;
	if (!agree(whole, fromStream)) return "a stream decoded differently from the bytes";
	if (!streamed.state.finished && !streamed.state.cancelled) return "the input was left open";

	let decoded = decode(randomStream(bytes, random).stream);
	let info = await settled(decoded.info());
	found = problem(info, false);
	if (found || info === "hang") return `info: ${found}`;
	if (isSuccess(whole) && (isFailure(info) || info.data.width !== whole.data.width)) {
		return "info() disagrees with image()";
	}
	for (let round = 0; round < 2; round++) {
		let bands = await settled(bandPixels(decoded.bands()));
		if (bands === "hang" || typeof bands === "string") return `bands: ${bands}`;
		if (
			isSuccess(whole) &&
			(bands.length !== whole.data.data.length ||
				!bands.every((value, index) => value === whole.data.data[index]))
		) {
			return "bands differ from image()";
		}
	}

	let controller = new AbortController();
	let aborting = decode(randomStream(bytes, random).stream, {
		signal: controller.signal,
		budget: 0,
	});
	let events: string[] = [];
	for (let type of ["header", "progress", "load", "error"]) {
		aborting.addEventListener(type, () => events.push(type));
	}
	let moment = random(3);
	if (moment === 0) aborting.addEventListener("header", () => controller.abort("stop"));
	if (moment === 1) setTimeout(() => controller.abort("stop"), random(3));
	if (moment === 2) queueMicrotask(() => controller.abort("stop"));
	let aborted = await settled(aborting.image());
	found = problem(aborted, true);
	if (found || aborted === "hang") return `abort: ${found}`;
	await new Promise((resolve) => setTimeout(resolve, 0));
	let terminal = events.filter((type) => type === "load" || type === "error");
	if (terminal.length !== 1 || events.at(-1) !== terminal[0]) return `events ${events.join()}`;
	if (events.includes("header") && events[0] !== "header") return `events ${events.join()}`;

	await using disposed = decode(randomStream(bytes, random).stream);
	found = problem(await settled(disposed.info()), false);
	return found && `await using: ${found}`;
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

describe.each([node, web])("fuzz, through the $variant zlib", (variant) => {
	useZlib(variant);

	test("mutants settle alike whole, streamed, banded and aborted", async () => {
		let files = await originals();
		let problems: string[] = [];
		for (let seed of [1, 2]) {
			let random = createRandom(seed);
			for (let index = 0; index < 400; index++) {
				let mutant = mutate(files[random(files.length)] as Uint8Array, random);
				let bytes = random(3) === 0 ? mutant.bytes : fixCRCs(mutant.bytes);
				let label = `seed ${seed} case ${index} (${mutant.kind})`;
				let probed = probe(bytes);
				if (isFailure(probed) && !(probed.error instanceof ImageError)) {
					problems.push(`${label}: probe failed without an ImageError`);
				}
				let found = await runCase(bytes, random);
				if (found) problems.push(`${label}: ${found}`);
			}
		}
		expect(problems).toEqual([]);
	});
});
