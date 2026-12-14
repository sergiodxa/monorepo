/**
 * Synthetic images the analysis tests and benchmarks share: seeded scenes with gradients and
 * shapes, flat colors, and noise, plus a decode that publishes an image in small bands, so
 * streaming is exercised without a codec.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, success } from "@sdxc/result";

import type { Image } from "../image.js";

import { DecodedImage } from "../decoded-image.js";

/** A small deterministic generator (mulberry32), so every run draws the same pixels. */
export function random(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/**
 * A photo-like scene: a diagonal gradient under a dozen seeded discs and rectangles, so hashes
 * have structure to find and two seeds give clearly different pictures.
 *
 * @param alpha - Whether the shapes are partly transparent and the corners see-through
 */
export function scene(width: number, height: number, seed: number, alpha = false): Image {
	let next = random(seed);
	let data = new Uint8ClampedArray(width * height * 4);
	let base = [next() * 255, next() * 255, next() * 255];
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let at = (y * width + x) * 4;
			let t = (x / width + y / height) / 2;
			data[at] = (base[0] as number) * (1 - t) + 40 * t;
			data[at + 1] = (base[1] as number) * t + 30;
			data[at + 2] = (base[2] as number) * (1 - t / 2);
			data[at + 3] = 255;
		}
	}
	for (let shape = 0; shape < 12; shape++) {
		let color = [next() * 255, next() * 255, next() * 255, alpha ? 80 + next() * 175 : 255];
		let cx = next() * width;
		let cy = next() * height;
		let radius = (0.05 + next() * 0.2) * Math.min(width, height);
		let disc = next() < 0.5;
		for (let y = Math.max(0, Math.floor(cy - radius)); y < Math.min(height, cy + radius); y++) {
			for (let x = Math.max(0, Math.floor(cx - radius)); x < Math.min(width, cx + radius); x++) {
				if (disc && (x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) continue;
				data.set(color, (y * width + x) * 4);
			}
		}
	}
	if (alpha) clearCorners(data, width, height);
	return { width, height, data };
}

/** Every pixel a seeded random color, with random alpha when `alpha` is set. */
export function noise(width: number, height: number, seed: number, alpha = false): Image {
	let next = random(seed);
	let data = new Uint8ClampedArray(width * height * 4);
	for (let at = 0; at < data.length; at += 4) {
		data[at] = next() * 256;
		data[at + 1] = next() * 256;
		data[at + 2] = next() * 256;
		data[at + 3] = alpha ? next() * 256 : 255;
	}
	return { width, height, data };
}

/** The left `share` of the columns in `left`, the rest in `right`. */
export function split(
	width: number,
	height: number,
	share: number,
	left: ArrayLike<number>,
	right: ArrayLike<number>,
): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let edge = Math.round(width * share);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) data.set(x < edge ? left : right, (y * width + x) * 4);
	}
	return { width, height, data };
}

/**
 * `image` as a decode publishing `rows` rows at a time with a yield between, the way a codec
 * streams, so an analysis reads it band by band.
 */
export function streamed(image: Image, rows = 7, alpha = true): DecodedImage {
	return new DecodedImage("test", undefined, undefined, async (job) => {
		let copy = { ...image, data: new Uint8ClampedArray(image.data.length) };
		let header = await job.header(
			{ format: "test", width: image.width, height: image.height, alpha },
			copy,
		);
		if (isFailure(header)) return header;
		let stride = image.width * 4;
		for (let row = 0; row < image.height; row += rows) {
			let end = Math.min(image.height, row + rows);
			copy.data.set(image.data.subarray(row * stride, end * stride), row * stride);
			job.rows(end);
			await new Promise((resolve) => setTimeout(resolve, 0));
			if (job.signal.aborted) break;
		}
		return success(undefined);
	});
}

/** Makes the four corner quarters' outer triangles fully transparent. */
function clearCorners(data: Uint8ClampedArray, width: number, height: number): void {
	let size = Math.floor(Math.min(width, height) / 4);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size - y; x++) {
			for (let [cx, cy] of [
				[x, y],
				[width - 1 - x, y],
				[x, height - 1 - y],
				[width - 1 - x, height - 1 - y],
			] as const) {
				data[(cy * width + cx) * 4 + 3] = 0;
			}
		}
	}
}
