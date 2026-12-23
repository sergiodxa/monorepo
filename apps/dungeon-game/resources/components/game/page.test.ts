/**
 * The size of the game on each page: pixels are whole pixels of the device, a phone held upright gets
 * letters it can read, and a room fills a small screen to its edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { densityFor, pixelOf } from "./page";

test("a wide page without fingers keeps every menu whole", () => {
	expect(pixelOf({ width: 1280, height: 720 }, 2, false)).toBe(3);
	expect(pixelOf({ width: 1280, height: 720 }, 1, false)).toBe(3);
});

test("a phone held upright has larger letters than its width would leave for a wide menu", () => {
	expect(pixelOf({ width: 390, height: 844 }, 3, true)).toBeCloseTo(5 / 3);
	expect(pixelOf({ width: 375, height: 553 }, 2, true)).toBe(1.5);
});

test("a tablet leaves room for tall rows", () => {
	expect(pixelOf({ width: 1180, height: 820 }, 2, true)).toBe(2.5);
});

test("a pixel is always whole on the device", () => {
	for (let density of [1, 2, 3]) {
		let pixel = pixelOf({ width: 844, height: 390 }, density, true);
		expect((pixel * density) % 1).toBeCloseTo(0);
	}
});

test("a room fills a small screen instead of being rounded down", () => {
	let room = { width: 640, height: 384 };
	let density = densityFor({ width: 667, height: 375 }, room, 2);
	expect((375 / room.height) * density).toBeCloseTo(2);
	expect(densityFor({ width: 0, height: 0 }, room, 2)).toBe(2);
});
