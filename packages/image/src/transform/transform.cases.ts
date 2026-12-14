/**
 * Fixtures the transform tests share: seeded random images, a decode that releases an image's
 * rows in random batches with a yield between them, and readers that turn a transform's
 * output into bytes or its error, so each test compares pixels in one line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, success } from "@sdxc/result";

import type { Image, ImageError, ImageInfo } from "../image.js";

import { DecodedImage } from "../decoded-image.js";

/** A generator of numbers from 0 to 1, the same sequence for the same seed (mulberry32). */
export function seeded(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/** A `width` × `height` image of random bytes; alpha is random too unless `opaque`. */
export function randomImage(width: number, height: number, seed: number, opaque = false): Image {
	let next = seeded(seed);
	let data = new Uint8ClampedArray(width * height * 4);
	for (let index = 0; index < data.length; index++) {
		data[index] = opaque && index % 4 === 3 ? 255 : Math.floor(next() * 256);
	}
	return { width, height, data };
}

/** A `width` × `height` image of smooth gradients and soft blobs, like a photo's content. */
export function smoothImage(width: number, height: number, seed: number): Image {
	let next = seeded(seed);
	let phase = [next() * 6, next() * 6, next() * 6];
	let data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			for (let channel = 0; channel < 3; channel++) {
				let wave = Math.sin(x / 7 + (phase[channel] as number)) * Math.cos(y / 5 + channel);
				data[index + channel] = 128 + 100 * wave;
			}
			data[index + 3] = 255;
		}
	}
	return { width, height, data };
}

/**
 * `image` as a decode that publishes its rows in random batches from `seed`, yielding to the
 * event loop between them, so a transform reading it sees partial bands.
 */
export function streamed(image: Image, seed: number): DecodedImage {
	let next = seeded(seed);
	return new DecodedImage("stream", undefined, undefined, async (job) => {
		let target: Image = {
			width: image.width,
			height: image.height,
			data: new Uint8ClampedArray(image.data.length),
		};
		let info = { format: "stream", width: image.width, height: image.height, alpha: true };
		let resumed = await job.header(info, target);
		if (isFailure(resumed)) return resumed;
		let stride = image.width * 4;
		let rows = 0;
		while (rows < image.height) {
			let batch = Math.min(image.height - rows, 1 + Math.floor(next() * 5));
			target.data.set(image.data.subarray(rows * stride, (rows + batch) * stride), rows * stride);
			rows += batch;
			job.rows(rows);
			await new Promise((resolve) => setTimeout(resolve, 0));
			if (job.signal.aborted) return success(undefined);
		}
		return success(undefined);
	});
}

/** A decode that holds its last rows back until {@link Held.release}. */
export interface Held {
	decode: DecodedImage;
	release(): void;
}

/**
 * `image` as a decode reporting `info`'s orientation and metadata, that publishes its first
 * `rows` rows and then waits for `release()`, so a test can tell a transform that streams
 * from one that waits for the input to end.
 */
export function held(
	image: Image,
	rows: number,
	info: Partial<Omit<ImageInfo, "width" | "height">> = {},
): Held {
	let { promise: released, resolve } = Promise.withResolvers<void>();
	let decode = new DecodedImage("held", undefined, undefined, async (job) => {
		let target: Image = { ...image, data: new Uint8ClampedArray(image.data.length) };
		let header = { format: "held", alpha: true, ...info, width: image.width, height: image.height };
		let resumed = await job.header(header, target);
		if (isFailure(resumed)) return resumed;
		let stride = image.width * 4;
		target.data.set(image.data.subarray(0, rows * stride));
		job.rows(rows);
		await released;
		target.data.set(image.data);
		job.rows(image.height);
		return success(undefined);
	});
	return { decode, release: () => resolve() };
}

/** The output's pixels, throwing its error so a test fails with the message. */
export async function pixels(decoded: DecodedImage): Promise<Image> {
	let result = await decoded.image();
	if (isFailure(result)) throw result.error;
	return result.data;
}

/** The output's error, or `undefined` when it succeeded. */
export async function errorOf(decoded: DecodedImage): Promise<ImageError | undefined> {
	let result = await decoded.image();
	return isFailure(result) ? result.error : undefined;
}

/** The output read band by band and joined, to compare with what `image()` resolves to. */
export async function fromBands(decoded: DecodedImage): Promise<Uint8ClampedArray> {
	let chunks: Uint8ClampedArray[] = [];
	for await (let band of decoded) chunks.push(band.data.slice());
	let joined = new Uint8ClampedArray(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
	let offset = 0;
	for (let chunk of chunks) {
		joined.set(chunk, offset);
		offset += chunk.length;
	}
	return joined;
}

/** The pixel at `x`, `y` of `image` as `[r, g, b, a]`. */
export function pixelAt(image: Image, x: number, y: number): number[] {
	let index = (y * image.width + x) * 4;
	return Array.from(image.data.subarray(index, index + 4));
}

/** The largest difference between two equally long byte arrays. */
export function maxDifference(a: ArrayLike<number>, b: ArrayLike<number>): number {
	let max = 0;
	for (let index = 0; index < a.length; index++) {
		max = Math.max(max, Math.abs((a[index] as number) - (b[index] as number)));
	}
	return max;
}
