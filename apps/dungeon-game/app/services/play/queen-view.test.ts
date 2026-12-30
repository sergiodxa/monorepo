/**
 * The view of the lair on a tablet and on a phone: the heads of Tiamat and the character are both in it from wherever
 * the character stands in front of her, and it never jumps as she comes, moves and goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Tiamat } from "~/app/services/game/tiamat/tiamat";

import { TILE } from "~/app/services/game/floor";
import { LAIR_SIZE, OPENINGS } from "~/app/services/game/tiamat/balance";
import { DETAIL } from "~/resources/art/sprite";

import { farther, fitGame } from "./fit";
import { middleWithQueen } from "./queen-view";
import { follow } from "./view";

/** The lair in pixels. */
const WHOLE = { width: LAIR_SIZE.columns * TILE, height: LAIR_SIZE.rows * TILE };

/** Tiamat as far as the view reads her. */
function queen(changes: Partial<Tiamat> = {}): Tiamat {
	let at = { x: 320, y: 220 };
	return { phase: 0, stage: "fights", time: 5, length: Infinity, at, ...changes } as Tiamat;
}

/** How much of the lair an iPad on its side shows. */
function tablet(): { width: number; height: number } {
	let near = fitGame({ width: 1180, height: 820 }, { density: 2, hasFingers: true, phone: null });
	let far = farther(near, 2);
	return { width: far.visible, height: 820 / (far.pixel * DETAIL) };
}

/** The part of the lair in sight with the character at a place. */
function sight(tiamat: Tiamat, hero: { x: number; y: number }) {
	let view = tablet();
	let middle = middleWithQueen(tiamat, { hero, middle: hero, view });
	let left = -follow(middle.x, view.width, WHOLE.width);
	let top = -follow(middle.y, view.height, WHOLE.height);
	return { left, top, right: left + view.width, bottom: top + view.height };
}

describe("on an iPad", () => {
	test.each(OPENINGS.spots)("shows her five heads and the character with her at %o", (at) => {
		for (let [x, y] of [
			[at.x, at.y + 40],
			[at.x - 90, at.y + 60],
			[at.x + 90, at.y + 60],
		] as const) {
			let { bottom, left, right, top } = sight(queen({ at }), { x, y });
			expect(top).toBeLessThanOrEqual(Math.max(0, at.y - 190));
			expect(left).toBeLessThanOrEqual(at.x - 120);
			expect(right).toBeGreaterThanOrEqual(at.x + 120);
			expect(bottom).toBeGreaterThanOrEqual(y + 20);
		}
	});

	test("never leaves the character out, however far from her", () => {
		for (let x of [30, 320, 610]) {
			for (let y of [70, 200, 350]) {
				let { bottom, left, right, top } = sight(queen({ phase: 2 }), { x, y });
				expect(x).toBeGreaterThan(left);
				expect(x).toBeLessThan(right);
				expect(y).toBeGreaterThan(top + 20);
				expect(y).toBeLessThan(bottom);
			}
		}
	});
});

test("starts and ends where the character is, so the view never jumps as she comes, moves and goes", () => {
	let hero = { x: 200, y: 340 };
	let view = tablet();
	let at = (changes: Partial<Tiamat>) =>
		middleWithQueen(queen(changes), { hero, middle: hero, view });
	expect(at({ stage: "rises", time: 0, length: 2.6 })).toEqual(hero);
	expect(at({ stage: "sinks", time: 0.9, length: 0.9 })).toEqual(hero);
	expect(at({ stage: "falls", time: 4.2, length: 4.2, phase: 2 })).toEqual(hero);
	expect(at({ stage: "rises", time: 0, length: 2.8, phase: 1 }).x).toBe(at({ phase: 1 }).x);
	expect(at({ stage: "sinks", time: 0, length: 0.9 })).toEqual(at({}));
});
