/**
 * Compares two pictures of one story pixel by pixel, and says where they differ.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";

import type { Result } from "@sdxc/result";

import { decode } from "@sdxc/png/decode";
import { isFailure, success } from "@sdxc/result";

/** How far apart a color channel may be, of 255, before a pixel counts: less than an eye sees. */
const TOLERANCE = 2;

/** What sets two pictures apart. */
export interface Difference {
	/** How many pixels differ, with those only one picture has. */
	pixels: number;
	/** The box around them, in pixels of a picture as large as both. */
	box: { x: number; y: number; width: number; height: number };
	/** Size of a picture as large as both. */
	size: { width: number; height: number };
}

/** The part of a decoded picture a comparison reads. */
export interface Pixels {
	width: number;
	height: number;
	/** Red, green, blue and alpha of each pixel. */
	data: ArrayLike<number>;
}

/** Reads two PNG files and compares them, or answers why one cannot be read. */
export async function compareFiles(
	before: string,
	after: string,
): Promise<Result<Difference | undefined, Error>> {
	let [old, current] = await Promise.all([readFile(before), readFile(after)]);
	if (old.equals(current)) return success(undefined);
	let [first, second] = await Promise.all([decode(old).image(), decode(current).image()]);
	if (isFailure(first)) return first;
	if (isFailure(second)) return second;
	return success(comparePixels(first.data, second.data));
}

/** What differs between two pictures laid over each other from their top left; nothing when equal. */
export function comparePixels(before: Pixels, after: Pixels): Difference | undefined {
	let width = Math.max(before.width, after.width);
	let height = Math.max(before.height, after.height);
	let pixels = 0;
	let [left, top, right, bottom] = [width, height, -1, -1];
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (isSame(before, after, x, y)) continue;
			pixels += 1;
			left = Math.min(left, x);
			right = Math.max(right, x);
			top = Math.min(top, y);
			bottom = y;
		}
	}
	if (pixels === 0) return undefined;
	let box = { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
	return { pixels, box, size: { width, height } };
}

/** Whether both pictures have this pixel, in colors an eye takes as one. */
function isSame(before: Pixels, after: Pixels, x: number, y: number): boolean {
	if (x >= before.width || y >= before.height) return false;
	if (x >= after.width || y >= after.height) return false;
	let old = (y * before.width + x) * 4;
	let current = (y * after.width + x) * 4;
	for (let channel = 0; channel < 4; channel++) {
		let apart = before.data[old + channel]! - after.data[current + channel]!;
		if (Math.abs(apart) > TOLERANCE) return false;
	}
	return true;
}
