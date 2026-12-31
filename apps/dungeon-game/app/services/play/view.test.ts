/**
 * Checks that the view of the town shows its closed gate whole to a character standing in front of it,
 * in every size of window, and never shows anything past the edges of the map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { BEFORE_STATUE, createChurch, STATUE_SPOT } from "~/app/services/game/church";
import { TOWN_GROUND } from "~/app/services/game/town";
import { GUARDIAN } from "~/resources/art/gods";

import { churchMiddleOf, follow, middleOf } from "./view";

const TILE = 16;
const WHOLE = TOWN_GROUND.length * TILE;

/** The last height the character's feet reach on the street, over the solid row before the gate. */
const DOORSTEP = (TOWN_GROUND.findIndex((row) => row.includes("G")) - 1) * TILE - 6;

/** A short phone held upright shows less than a room, and the largest window up to twice as much. */
const HEIGHTS = [147, 192, 200, 240, 300, 383];

/** How tall the statue of the church stands over its feet, from the wings to the base. */
const STATUE = GUARDIAN.bitmap.height / 2;

describe("the view of the town", () => {
	test.each(HEIGHTS)("shows the foot of the gate in a window %i high", (height) => {
		let top = -follow(middleOf(DOORSTEP, WHOLE, height), height, WHOLE);
		expect(top + height).toBe(WHOLE);
		expect(DOORSTEP - top).toBeGreaterThan(40);
	});

	test.each(HEIGHTS)("stays inside of the map in a window %i high", (height) => {
		for (let y = 0; y <= WHOLE; y++) {
			let top = -follow(middleOf(y, WHOLE, height), height, WHOLE);
			expect(top).toBeGreaterThanOrEqual(0);
			expect(top + height).toBeLessThanOrEqual(WHOLE);
		}
	});

	test("centers a map smaller than the window", () => {
		expect(follow(100, 300, 200)).toBe(50);
	});
});

test.each([192, 200, 240, 300])(
	"whoever wakes in the church sees the statue whole in a window %i high",
	(height) => {
		let whole = createChurch().tiles.length * TILE;
		let top = -follow(churchMiddleOf(BEFORE_STATUE.y), height, whole);
		expect(top).toBeLessThanOrEqual(STATUE_SPOT.y - STATUE);
		expect(top + height).toBeGreaterThan(BEFORE_STATUE.y);
	},
);
