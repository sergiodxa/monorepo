/**
 * WebP jobs on a thread compared with the same jobs inline, observed once and reported as
 * plain data, so the Bun probe and Chromium run the same scenarios: equal bytes and pixels for
 * lossy, lossless and translucent files, streamed input, transcoding, an abort mid-decode and
 * many concurrent jobs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { isFailure } from "@sdxc/result";

import type { WebP } from "./webp.js";

import { decode } from "./decode.js";
import { encode } from "./encode.js";

/** What the scenarios saw; every `same` field is true when threaded matched inline. */
export interface Observations {
	encodes: Array<{ options: WebP.EncodeOptions; same: boolean; length: number }>;
	decodes: Array<{ options: WebP.EncodeOptions; same: boolean }>;
	streamed: { same: boolean; bands: number };
	transcoded: { same: boolean };
	aborted: { code: string | undefined; ms: number; next: boolean };
	concurrent: { jobs: number; same: number };
}

/**
 * Value noise with hard-edged panels, `width` × `height`, the same on every runtime; with
 * `alpha`, the panels are translucent.
 */
function picture(width: number, height: number, alpha = false): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let seed = 0x2545f491;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			seed ^= seed << 13;
			seed ^= seed >>> 17;
			seed ^= seed << 5;
			let grain = (seed >>> 0) % 24;
			let panel = (Math.floor(x / 80) + Math.floor(y / 60)) % 2 === 0;
			let at = (y * width + x) * 4;
			data[at] = (panel ? 200 : (x * 255) / width) + grain;
			data[at + 1] = (y * 255) / height;
			data[at + 2] = panel ? 40 : 160 + grain;
			data[at + 3] = alpha && panel ? 128 : 255;
		}
	}
	return { width, height, data };
}

/** The bytes of a result, or an empty array for a failure. */
function bytesOf(result: Result<Uint8Array, Error>): Uint8Array {
	return isFailure(result) ? new Uint8Array(0) : result.data;
}

/** Whether two byte arrays hold the same bytes. */
function equal(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
	if (a.length !== b.length || a.length === 0) return false;
	for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return false;
	return true;
}

/** The pixels a decode reads, or none for a failure. */
async function pixels(
	input: Uint8Array | ReadableStream<Uint8Array>,
	thread: boolean,
): Promise<Uint8ClampedArray> {
	let image = await decode(input, { thread }).image();
	return isFailure(image) ? new Uint8ClampedArray(0) : image.data.data;
}

/** `bytes` as a stream of `size`-byte chunks. */
function chunked(bytes: Uint8Array, size: number): ReadableStream<Uint8Array> {
	let offset = 0;
	return new ReadableStream<Uint8Array>({
		pull(controller) {
			if (offset >= bytes.length) return controller.close();
			controller.enqueue(bytes.slice(offset, offset + size));
			offset += size;
		},
	});
}

/** Runs every scenario on the current runtime. */
export async function observe(): Promise<Observations> {
	let image = picture(640, 480);
	let layouts: WebP.EncodeOptions[] = [
		{},
		{ effort: 0, quality: 92 },
		{ lossless: true },
		{ lossless: true, effort: 0 },
	];
	let encodes: Observations["encodes"] = [];
	let decodes: Observations["decodes"] = [];
	let files: Uint8Array[] = [];
	for (let options of layouts) {
		let inline = bytesOf(await encode(image, { ...options, thread: false }).bytes());
		let threaded = bytesOf(await encode(image, { ...options, thread: true }).bytes());
		encodes.push({ options, same: equal(inline, threaded), length: threaded.length });
		files.push(inline);
		decodes.push({
			options,
			same: equal(await pixels(inline, false), await pixels(inline, true)),
		});
	}
	let [file = new Uint8Array(0)] = files;
	let bands = 0;
	let streaming = decode(chunked(file, 4096), { thread: true });
	streaming.addEventListener("progress", () => (bands += 1));
	let streamed = await streaming.image();
	let streamedPixels = isFailure(streamed) ? new Uint8ClampedArray(0) : streamed.data.data;
	let inlineTranscode = bytesOf(
		await encode(decode(file, { thread: false }), { thread: false }).bytes(),
	);
	let threadedTranscode = bytesOf(
		await encode(decode(file, { thread: true }), { thread: true }).bytes(),
	);
	let large = bytesOf(await encode(picture(2400, 1600), { effort: 0, thread: true }).bytes());
	let translucent = picture(640, 480, true);
	let alphaInline = bytesOf(await encode(translucent, { thread: false }).bytes());
	let alphaThreaded = bytesOf(await encode(translucent, { thread: true }).bytes());
	encodes.push({
		options: { alphaQuality: 100 },
		same: equal(alphaInline, alphaThreaded),
		length: alphaThreaded.length,
	});
	decodes.push({
		options: { alphaQuality: 100 },
		same: equal(await pixels(alphaInline, false), await pixels(alphaInline, true)),
	});
	let controller = new AbortController();
	let decoding = decode(large, { thread: true, signal: controller.signal });
	let pending = decoding.image();
	await new Promise<void>((resolve) =>
		decoding.addEventListener("header", () => resolve(), { once: true }),
	);
	let started = performance.now();
	controller.abort(new Error("Not needed"));
	let aborted = await pending;
	let ms = performance.now() - started;
	let next = await decode(file, { thread: true }).image();
	let reference = await pixels(file, false);
	let jobs = await Promise.all(Array.from({ length: 16 }, () => pixels(file, true)));
	return {
		encodes,
		decodes,
		streamed: { same: equal(streamedPixels, reference), bands },
		transcoded: { same: equal(inlineTranscode, threadedTranscode) },
		aborted: {
			code: isFailure(aborted) ? aborted.error.code : undefined,
			ms,
			next: !isFailure(next) && equal(next.data.data, reference),
		},
		concurrent: { jobs: jobs.length, same: jobs.filter((job) => equal(job, reference)).length },
	};
}
