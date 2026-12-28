/**
 * The glass over a finger never sits under it, wherever on the page the finger is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { LENS, lensAt } from "./lens";

describe("lensAt", () => {
	test("goes over the finger, in its middle", () => {
		let { x, y } = lensAt({ x: 400, y: 600 }, 820);
		expect(x + LENS.width / 2).toBe(400);
		expect(y + LENS.height).toBeLessThan(600);
	});

	test.each([5, 200, 410, 600, 815])("stays on the page and off a finger at %i", (x) => {
		for (let y of [5, 80, 160, 400, 1100]) {
			let place = lensAt({ x, y }, 820);
			expect(place.x).toBeGreaterThanOrEqual(0);
			expect(place.x + LENS.width).toBeLessThanOrEqual(820);
			expect(place.y).toBeGreaterThanOrEqual(0);
			let isOver = x > place.x && x < place.x + LENS.width;
			expect(isOver && y > place.y && y < place.y + LENS.height).toBe(false);
		}
	});
});
