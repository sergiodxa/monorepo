/**
 * Tests for the row writers: every color type, bit depth and `tRNS` form against a
 * per-sample reference written straight from the specification, on random rows, placed both
 * contiguously and at an Adam7 step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { Palette } from "./pixels.js";

import { CHANNELS, rowWriter, target } from "./pixels.js";

/** Every color type with the bit depths PNG allows for it. */
const FORMATS = [
	[0, [1, 2, 4, 8, 16]],
	[2, [8, 16]],
	[3, [1, 2, 4, 8]],
	[4, [8, 16]],
	[6, [8, 16]],
] as const;

/** A deterministic pseudo-random byte source. */
function random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state >>> 24;
	};
}

/** Sample `index` of `row` at `bitDepth`, most significant bits first. */
function sample(row: Uint8Array, index: number, bitDepth: number): number {
	if (bitDepth === 8) return row[index] ?? 0;
	if (bitDepth === 16) return ((row[index * 2] ?? 0) << 8) | (row[index * 2 + 1] ?? 0);
	let bit = index * bitDepth;
	return ((row[bit >> 3] ?? 0) >> (8 - bitDepth - (bit & 7))) & ((1 << bitDepth) - 1);
}

/** A sample scaled to 8 bits, rounded to the nearest level. */
function scale(value: number, bitDepth: number): number {
	return bitDepth === 8 ? value : Math.round((value * 255) / ((1 << bitDepth) - 1));
}

/** Pixel `i` of `row` as RGBA, as the specification describes the conversion. */
function reference(
	row: Uint8Array,
	i: number,
	colorType: number,
	bitDepth: number,
	palette: Palette,
): number[] {
	let channels = CHANNELS[colorType] ?? 1;
	let samples = Array.from({ length: channels }, (_, c) => sample(row, i * channels + c, bitDepth));
	let trns = palette.transparency;
	let key = (index: number) => ((trns?.[index * 2] ?? 0) << 8) | (trns?.[index * 2 + 1] ?? 0);
	let [first = 0, second = 0, third = 0, fourth = 0] = samples;
	if (colorType === 3) {
		let colors = palette.colors ?? new Uint8Array(0);
		if (first * 3 >= colors.length) return [0, 0, 0, 255];
		let rgb = [...colors.subarray(first * 3, first * 3 + 3)];
		return [...rgb, trns?.[first] ?? 255];
	}
	if (colorType === 0) {
		let level = scale(first, bitDepth);
		return [level, level, level, trns && first === key(0) ? 0 : 255];
	}
	if (colorType === 4) {
		let level = scale(first, bitDepth);
		return [level, level, level, scale(second, bitDepth)];
	}
	let rgb = [scale(first, bitDepth), scale(second, bitDepth), scale(third, bitDepth)];
	if (colorType === 6) return [...rgb, scale(fourth, bitDepth)];
	let keyed = trns && first === key(0) && second === key(1) && third === key(2);
	return [...rgb, keyed ? 0 : 255];
}

describe("rowWriter", () => {
	for (let [colorType, depths] of FORMATS) {
		for (let bitDepth of depths) {
			for (let keyed of [false, true]) {
				test(`color type ${colorType} at ${bitDepth} bits${keyed ? " with tRNS" : ""}`, () => {
					let next = random(colorType * 100 + bitDepth + (keyed ? 7 : 0));
					let count = 37;
					let channels = CHANNELS[colorType] ?? 1;
					let row = Uint8Array.from({ length: Math.ceil((count * channels * bitDepth) / 8) }, next);
					let palette: Palette = { colors: undefined, transparency: undefined };
					if (colorType === 3) {
						let entries = Math.max(1, (1 << bitDepth) - 1);
						palette.colors = Uint8Array.from({ length: entries * 3 }, next);
						if (keyed) palette.transparency = Uint8Array.from({ length: entries >> 1 }, next);
					} else if (keyed && (colorType === 0 || colorType === 2)) {
						let firstPixel = Array.from({ length: channels }, (_, c) => sample(row, c, bitDepth));
						palette.transparency = Uint8Array.from(
							firstPixel.flatMap((value) => [value >> 8, value & 0xff]),
						);
					}
					let write = rowWriter({ colorType, bitDepth }, palette);
					for (let step of [1, 2]) {
						let bytes = new Uint8ClampedArray(count * step * 4);
						write(row, target(bytes), 0, count, step);
						for (let i = 0; i < count; i++) {
							let at = i * step * 4;
							expect([...bytes.subarray(at, at + 4)], `pixel ${i}`).toEqual(
								reference(row, i, colorType, bitDepth, palette),
							);
						}
					}
				});
			}
		}
	}
});
