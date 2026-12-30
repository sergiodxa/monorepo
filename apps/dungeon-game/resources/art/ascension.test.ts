/**
 * Where the statue stands behind the cards of the new skills: large, and whole whenever there are few
 * enough cards to leave it room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { placeStatue } from "./ascension";

const STATUE = { width: 44, height: 66 };
const DESKTOP = { x: 0, y: 0, width: 427, height: 267 };
const PHONE = { x: 0, y: 0, width: 260, height: 563 };

test("behind three cards it is so large that its feet are out of the page", () => {
	let { scale, x, y } = placeStatue(STATUE, { cards: 3, frameBox: DESKTOP, isStacked: false });

	expect(y + scale * STATUE.height).toBeGreaterThan(DESKTOP.height);
	expect(Math.abs(x + (scale * STATUE.width) / 2 - DESKTOP.width / 2)).toBeLessThanOrEqual(1);
});

test("it stands whole between two cards, and to the left of the only one", () => {
	for (let cards of [1, 2]) {
		let { scale, x, y } = placeStatue(STATUE, { cards, frameBox: DESKTOP, isStacked: false });
		expect(y + scale * STATUE.height).toBeLessThanOrEqual(DESKTOP.height);
		if (cards === 1) expect(x + scale * STATUE.width).toBeLessThan(DESKTOP.width / 2);
	}
});

test("on an upright page it stands on top, inside the frame, for any number of cards", () => {
	for (let cards of [1, 2, 3]) {
		let { scale, x, y } = placeStatue(STATUE, { cards, frameBox: PHONE, isStacked: true });
		expect(x).toBeGreaterThanOrEqual(16);
		expect(y + scale * STATUE.height).toBeLessThan(PHONE.height * 0.75);
	}
});
