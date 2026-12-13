/**
 * The inputs the raster benchmarks draw with, generated so every run and runtime sees the same
 * pixels: photo-like images with fine detail that aliases when drawn small, and the Inter face
 * `@sdxc/font` tests against, as bytes and as a path for libraries that load fonts from disk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { Image } from "@sdxc/image";

/** Inter Regular on disk, for libraries that register a font by its path. */
export const FONT_PATH = fileURLToPath(
	new URL("../../font/src/fixtures/inter-regular.ttf", import.meta.url),
);

/** Inter Regular's bytes. */
export function fontBytes(): Uint8Array {
	return new Uint8Array(readFileSync(FONT_PATH));
}

/** A deterministic pseudo-random generator returning numbers in `0–1`. */
export function random(seed: number): () => number {
	let state = seed >>> 0 || 1;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state / 4294967296;
	};
}

/**
 * An opaque photo-like image: two smooth colour fields, a band of 2 px stripes and grain. The
 * stripes and grain are finer than any slot the cards draw it into, so a minified draw that
 * skips prefiltering shows moiré where an averaged one shows an even tone.
 */
export function photo(width: number, height: number, seed: number): Image {
	let data = new Uint8ClampedArray(width * height * 4);
	let next = random(seed);
	let hue = next() * 255;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = (y * width + x) * 4;
			let u = x / width;
			let v = y / height;
			let grain = (next() - 0.5) * 40;
			let stripe = y > height * 0.4 && y < height * 0.6 && (x >> 1) % 2 === 0 ? 90 : 0;
			data[index] = hue * (1 - u) + 200 * u * v + grain + stripe;
			data[index + 1] = 60 + 150 * v + grain + stripe;
			data[index + 2] = 220 * (1 - v) + 30 * u + grain + stripe;
			data[index + 3] = 255;
		}
	}
	return { width, height, data };
}
