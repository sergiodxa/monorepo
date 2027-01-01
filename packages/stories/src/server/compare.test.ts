/**
 * Tests the comparison of two pictures: what an eye cannot see is equal, and a difference says how
 * big it is and where.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Pixels } from "./compare.js";

import { comparePixels } from "./compare.js";

/** A gray picture with some pixels, by `x,y`, in another gray. */
function picture(width: number, height: number, marks: Record<string, number> = {}): Pixels {
	let data = Array.from({ length: width * height }, (_, index) => {
		let gray = marks[`${index % width},${Math.floor(index / width)}`] ?? 100;
		return [gray, gray, gray, 255];
	});
	return { width, height, data: data.flat() };
}

test("takes colors an eye cannot tell apart as equal", () => {
	expect(comparePixels(picture(4, 4), picture(4, 4, { "1,1": 102 }))).toBeUndefined();
	expect(comparePixels(picture(4, 4), picture(4, 4, { "1,1": 103 }))).toBeDefined();
});

test("counts what differs and puts a box around it", () => {
	expect(comparePixels(picture(9, 9), picture(9, 9, { "2,5": 0, "6,3": 0 }))).toEqual({
		pixels: 2,
		box: { x: 2, y: 3, width: 5, height: 3 },
		size: { width: 9, height: 9 },
	});
});

test("counts what only the larger picture has", () => {
	expect(comparePixels(picture(3, 2), picture(3, 4))).toEqual({
		pixels: 6,
		box: { x: 0, y: 2, width: 3, height: 2 },
		size: { width: 3, height: 4 },
	});
});
