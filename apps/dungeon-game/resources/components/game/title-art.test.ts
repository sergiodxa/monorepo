/**
 * The title's country goes on past the screen without moving: a window that grows uncovers more of
 * it, and every place already in sight stays as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { SCREEN } from "~/app/services/game/floor";

import type { Margins, Pixels } from "./title-art";

import { drawNight, findSparkles } from "./title-art";

/** The rows of a drawing between two margins, cut from one drawn with wider ones. */
function cut(night: Pixels, wide: Margins, narrow: Margins): string[] {
	let width = narrow.left + SCREEN.width + narrow.right;
	let height = narrow.top + SCREEN.height + narrow.bottom;
	return Array.from({ length: height }, (_, row) => {
		let start = ((row + wide.top - narrow.top) * night.width + wide.left - narrow.left) * 4;
		return night.data.slice(start, start + width * 4).join();
	});
}

const NARROW: Margins = { left: 31, top: 9, right: 14, bottom: 22 };

const WIDE: Margins = { left: 160, top: 120, right: 201, bottom: 140 };

test("a wider window shows the same country, and more of it", () => {
	let narrow = drawNight(NARROW);
	let wide = drawNight(WIDE);

	expect([narrow.width, narrow.height]).toEqual([365, 223]);
	expect(cut(wide, WIDE, NARROW)).toEqual(cut(narrow, NARROW, NARROW));
});

test("the night leaves no pixel empty", () => {
	let { data } = drawNight(WIDE);

	expect(data.every((value, index) => index % 4 !== 3 || value === 255)).toBe(true);
});

test("stars shine only past the screen, over the mountains, and each in its own place", () => {
	let near = findSparkles(NARROW);
	let far = findSparkles(WIDE);

	expect(far.length).toBeGreaterThan(near.length);
	expect(far).toEqual(expect.arrayContaining(near));
	for (let { x, y } of far) {
		expect(x < 0 || y < 0 || x >= SCREEN.width).toBe(true);
		expect(y).toBeLessThan(88);
	}
});
