/**
 * Checks where the object of a mage is drawn: beside the body, on the side of the hand that holds it,
 * since one drawn over the chest or behind the back tells nothing of what is held.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, it } from "vitest";

import type { Facing, Hand } from "~/app/services/game/types";
import type { Arms } from "~/resources/art/artwork";
import type { Picture } from "~/resources/art/sprite";

import { plainFocus } from "~/app/services/game/gear";
import { arena } from "~/app/test/arena";
import { DETAIL } from "~/resources/art/sprite";
import { FOCUSES } from "~/resources/art/weapons";

import { drawArms } from "./arms";
import { restOf } from "./stance";

/** How far to the side of the character the middle of a book in a hand is drawn. */
function sideOf(hand: Hand, facing: Facing): number {
	let grid = FOCUSES.book.iron.grid;
	let picture = {
		width: grid[0]!.length * DETAIL,
		height: grid.length * DETAIL,
	} as Picture;
	let middle = Number.NaN;
	let origin = 0;
	let context = {
		save() {},
		restore() {},
		rotate() {},
		translate: (x: number) => (origin = x),
		drawImage: (_: Picture, x: number, __: number, width: number) => {
			middle = origin + x + width / 2;
		},
	} as unknown as CanvasRenderingContext2D;
	let { hero, progress } = arena({
		right: null,
		left: null,
		[hand]: plainFocus("book", "iron", "book"),
	});
	let { gear } = progress;
	let arms = { focuses: { book: { iron: picture } } } as unknown as Arms;
	let stance = restOf(gear, facing);
	hero.facing = facing;
	for (let isFront of [false, true]) {
		drawArms({ context }, { arms, gear, hero, stance }, isFront);
	}
	return middle - hero.x;
}

it("draws an object at the side of the hand that holds it", () => {
	expect(sideOf("left", "down")).toBeCloseTo(6, 0);
	expect(sideOf("right", "down")).toBeCloseTo(-6, 0);
});

it("leaves an object in sight past the body when it is behind", () => {
	for (let facing of ["up", "right"] as const) {
		expect(sideOf("left", facing)).toBeLessThan(-6);
	}
	for (let facing of ["up", "left"] as const) {
		expect(sideOf("right", facing)).toBeGreaterThan(6);
	}
});
