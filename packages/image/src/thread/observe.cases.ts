/**
 * Codec jobs on threads, observed once through the test codec and reported as plain data, so
 * Node's tests, the Bun probe and Chromium run the same scenarios: equal output, streaming,
 * pauses, aborts, crashes, failures, fallbacks, concurrency and encodes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure } from "@sdxc/result";
import { Pool } from "@sdxc/threads";

import type { ImageBand, ImageError } from "../image.js";

import type { FakeImage } from "./cases/fake.cases.js";

import {
	MODE,
	ORIGIN,
	fakeDecode,
	fakeEncode,
	fakeFile,
	foldedOffloader,
	missingOffloader,
} from "./cases/fake.cases.js";

/** A result reduced to what the tests compare. */
type Outcome = { value: unknown } | { code: ImageError.Code; message: string; cause?: string };

/** What the scenarios saw. */
export interface Observations {
	threaded: boolean;
	whole: { inline: number[]; threaded: number[]; onThread: boolean; inlineHere: boolean };
	small: { onThread: boolean };
	forcedInline: { onThread: boolean };
	streamed: { firstBandBeforeEnd: boolean; rows: number[]; progress: number; loaded: boolean };
	paused: { info: Outcome; afterAbort: Outcome };
	abortRunning: { outcome: Outcome; ms: number; next: Outcome };
	crash: { outcome: Outcome; next: Outcome };
	fail: Outcome;
	thrown: Outcome;
	truncated: Outcome;
	missing: { first: Outcome; firstOnThread: boolean; second: Outcome };
	folded: { onThread: boolean };
	concurrent: { jobs: number; equal: number; onThread: number };
	encode: { inline: number[]; threaded: number[]; fromDecode: number[] };
	ownPool: { value: Outcome; closed: Outcome };
}

/** Flattens a result for comparison. */
function outcome(result: Result<unknown, ImageError>): Outcome {
	if (!isFailure(result)) return { value: true };
	let { code, message, cause } = result.error;
	return cause instanceof Error ? { code, message, cause: cause.message } : { code, message };
}

/** The first red value of each row. */
function rowValues(image: FakeImage): number[] {
	let values: number[] = [];
	for (let row = 0; row < image.height; row++) values.push(image.data[row * image.width * 4] ?? 0);
	return values;
}

/** Decodes `bytes` whole, returning the row values and where it ran. */
async function whole(
	bytes: Uint8Array,
	thread?: boolean | Pool,
): Promise<{ rows: number[]; onThread: boolean }> {
	let image = await fakeDecode(bytes, { thread }).image();
	if (isFailure(image)) return { rows: [], onThread: false };
	return { rows: rowValues(image.data), onThread: image.data.origin !== ORIGIN };
}

/** A stream the test feeds by hand. */
function controlled(): {
	stream: ReadableStream<Uint8Array>;
	push(bytes: Uint8Array): void;
	close(): void;
} {
	let controller!: ReadableStreamDefaultController<Uint8Array>;
	let stream = new ReadableStream<Uint8Array>({
		start(control) {
			controller = control;
		},
	});
	return { stream, push: (bytes) => controller.enqueue(bytes), close: () => controller.close() };
}

/** Runs every scenario on the current runtime. */
export async function observe(): Promise<Observations> {
	let file = fakeFile(8, 6);
	let inline = await whole(file, false);
	let threaded = await whole(file, true);
	let bands: number[] = [];
	let feed = controlled();
	let streaming = fakeDecode(feed.stream, { thread: true });
	let progress = 0;
	let loaded = false;
	streaming.addEventListener("progress", () => (progress += 1));
	streaming.addEventListener("load", () => (loaded = true));
	let reader = streaming.bands().getReader();
	feed.push(file.subarray(0, 5));
	let first = await reader.read();
	let firstBandBeforeEnd = !first.done;
	let rowsOf = (band: ImageBand) => {
		for (let row = 0; row < band.height; row++) bands.push(band.data[row * band.width * 4] ?? 0);
	};
	if (!first.done) rowsOf(first.value);
	feed.push(file.subarray(5));
	feed.close();
	while (true) {
		let next = await reader.read();
		if (next.done) break;
		rowsOf(next.value);
	}
	let pausedFeed = controlled();
	let pauseController = new AbortController();
	let paused = fakeDecode(pausedFeed.stream, { thread: true, signal: pauseController.signal });
	pausedFeed.push(file.subarray(0, 3));
	let pausedInfo = await paused.info();
	pauseController.abort(new Error("No pixels wanted"));
	let afterAbort = await paused.image();
	let hang = new AbortController();
	let hanging = fakeDecode(fakeFile(8, 6, MODE.hang), { thread: true, signal: hang.signal });
	let rows = new Promise<void>((resolve) =>
		hanging.addEventListener("progress", () => resolve(), { once: true }),
	);
	let pending = hanging.image();
	await rows;
	let started = performance.now();
	hang.abort(new Error("Took too long"));
	let aborted = await pending;
	let ms = performance.now() - started;
	let abortNext = await fakeDecode(file, { thread: true }).image();
	let crashed = await fakeDecode(fakeFile(8, 6, MODE.crash), { thread: true }).image();
	let crashNext = await fakeDecode(file, { thread: true }).image();
	let missing = await fakeDecode(file, { thread: true }, missingOffloader()).image();
	let missingAgain = await fakeDecode(file, { thread: true }, missingOffloader()).image();
	let folded = await fakeDecode(file, { thread: true }, foldedOffloader()).image();
	let jobs = await Promise.all(Array.from({ length: 24 }, () => whole(file)));
	let source = fakeDecode(file, { thread: true });
	let encodeBytes = async (input: FakeImage | typeof source, thread: boolean) => {
		let bytes = await fakeEncode(input, { prefix: 9, thread }).bytes();
		return isFailure(bytes) ? [] : [...bytes.data];
	};
	let decodedImage = await fakeDecode(file, { thread: false }).image();
	let pixels = isFailure(decodedImage) ? undefined : decodedImage.data;
	let pool = new Pool({ size: 1 });
	let ownValue = await fakeDecode(file, { thread: pool }).image();
	let ownHang = fakeDecode(fakeFile(8, 6, MODE.hang), { thread: pool });
	let ownPending = ownHang.image();
	await new Promise<void>((resolve) =>
		ownHang.addEventListener("progress", () => resolve(), { once: true }),
	);
	pool.close();
	return {
		threaded: new Pool().threaded,
		whole: {
			inline: inline.rows,
			threaded: threaded.rows,
			onThread: threaded.onThread,
			inlineHere: !inline.onThread,
		},
		small: { onThread: (await whole(fakeFile(3, 3))).onThread },
		forcedInline: { onThread: (await whole(fakeFile(8, 6), false)).onThread },
		streamed: { firstBandBeforeEnd, rows: bands, progress, loaded },
		paused: { info: outcome(pausedInfo), afterAbort: outcome(afterAbort) },
		abortRunning: { outcome: outcome(aborted), ms, next: outcome(abortNext) },
		crash: { outcome: outcome(crashed), next: outcome(crashNext) },
		fail: outcome(await fakeDecode(fakeFile(8, 6, MODE.fail), { thread: true }).image()),
		thrown: outcome(await fakeDecode(fakeFile(8, 6, MODE.throw), { thread: true }).image()),
		truncated: outcome(await fakeDecode(file.subarray(0, 6), { thread: true }).image()),
		missing: {
			first: outcome(missing),
			firstOnThread: !isFailure(missing) && missing.data.origin !== ORIGIN,
			second: outcome(missingAgain),
		},
		folded: { onThread: !isFailure(folded) && folded.data.origin !== ORIGIN },
		concurrent: {
			jobs: jobs.length,
			equal: jobs.filter((job) => job.rows.join() === inline.rows.join()).length,
			onThread: jobs.filter((job) => job.onThread).length,
		},
		encode: {
			inline: pixels ? await encodeBytes(pixels, false) : [],
			threaded: pixels ? await encodeBytes(pixels, true) : [],
			fromDecode: await encodeBytes(source, true),
		},
		ownPool: { value: outcome(ownValue), closed: outcome(await ownPending) },
	};
}
