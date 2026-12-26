/**
 * Seeded fuzzing of `decode` and `probe`: fixtures with flipped bits, cut ends, shuffled and
 * repeated segments, forged dimensions, damaged entropy-coded data and stray markers, read
 * whole and as streams in random chunks through every reader and with aborts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readdir, readFile } from "node:fs/promises";

import type { Image, ImageBand } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { decode } from "./decode.js";
import { probe } from "./probe.js";

/**
 * Milliseconds one reader may take before it counts as a hang. A decode that is
 * slow because the package suite is sharing the runner still finishes inside this.
 */
const CASE_LIMIT_MS = 10_000;

/**
 * Milliseconds the whole mutant suite may take. Replaying it with every decode on a
 * thread runs past the package project's 20s default on a busy runner, and the same
 * case is imported by that replay.
 */
const FUZZ_TIMEOUT_MS = 120_000;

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

/** Every `.jpg` fixture's bytes, the unsupported kinds included. */
async function originals(): Promise<Uint8Array[]> {
	let directory = new URL("./fixtures/", import.meta.url);
	let names = (await readdir(directory)).filter((name) => name.endsWith(".jpg")).sort();
	return await Promise.all(
		names.map(async (name) => new Uint8Array(await readFile(new URL(name, directory)))),
	);
}

/** Offset and end of every marker segment that carries a length, up to the first scan's data. */
function segments(bytes: Uint8Array): Array<[number, number]> {
	let found: Array<[number, number]> = [];
	let offset = 2;
	while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
		let end = offset + 2 + (((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0));
		if (end > bytes.length) break;
		found.push([offset, end]);
		if (bytes[offset + 1] === 0xda) break;
		offset = end;
	}
	return found;
}

/** Where the first scan's entropy-coded data starts, or the end of the file. */
function scanData(bytes: Uint8Array): number {
	let last = segments(bytes).at(-1);
	return last && bytes[last[0] + 1] === 0xda ? last[1] : bytes.length;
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
			let found = segments(bytes);
			let parts: Uint8Array[] = found.map(([start, end]) => bytes.slice(start, end));
			let first = random(parts.length);
			let second = random(parts.length);
			[parts[first], parts[second]] = [parts[second] as Uint8Array, parts[first] as Uint8Array];
			if (random(2) === 0) parts.splice(random(parts.length), 0, parts[random(parts.length)]!);
			let rest = bytes.slice(found.at(-1)?.[1] ?? 2);
			let shuffled = [bytes.slice(0, 2), ...parts, rest];
			return {
				kind: "segment shuffle",
				bytes: Uint8Array.from(shuffled.flatMap((part) => [...part])),
			};
		}
		case 3: {
			let frame = segments(bytes).find(
				([at]) => (bytes[at + 1] ?? 0) >= 0xc0 && (bytes[at + 1] ?? 0) <= 0xc2,
			);
			if (frame) bytes.set([random(256), random(256), random(256), random(256)], frame[0] + 5);
			return { kind: "forged dimensions", bytes };
		}
		case 4: {
			let start = scanData(bytes);
			for (let writes = 1 + random(6); writes > 0 && start < bytes.length - 2; writes--) {
				bytes[start + random(bytes.length - 2 - start)] = random(256);
			}
			return { kind: "entropy-coded data", bytes };
		}
		case 5: {
			let start = scanData(bytes);
			let at = start + random(Math.max(1, bytes.length - start));
			let marker = [0xd0 + random(8), 0xd9, 0xda, 0xc4, 0xdd, 0xff, 0x00][random(7)] as number;
			return {
				kind: "stray marker",
				bytes: Uint8Array.from([...bytes.subarray(0, at), 0xff, marker, ...bytes.subarray(at)]),
			};
		}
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
	if (error.format !== "jpeg") return `failed as ${error.format}`;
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
	let probed = probe(bytes);
	if (isSuccess(whole) && (isFailure(probed) || probed.data.width !== whole.data.width)) {
		return "probe() disagrees with image()";
	}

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

describe("fuzz", () => {
	test(
		"mutants settle alike whole, streamed, banded and aborted",
		{ timeout: FUZZ_TIMEOUT_MS },
		async () => {
			let files = await originals();
			let problems: string[] = [];
			for (let seed of [1, 2]) {
				let random = createRandom(seed);
				for (let index = 0; index < 250; index++) {
					let { kind, bytes } = mutate(files[random(files.length)] as Uint8Array, random);
					let found = await runCase(bytes, random);
					if (found) problems.push(`seed ${seed} case ${index} (${kind}): ${found}`);
				}
			}
			expect(problems).toEqual([]);
		},
	);
});
