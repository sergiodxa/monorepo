/**
 * An animal by a wall is drawn beside it, the same whichever way it looks, and moves a pixel at a time as
 * its rider comes closer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { fits } from "~/app/services/game/movement";
import { arena, CENTER } from "~/app/test/arena";

import { asideOf } from "./mount";

test("an animal in the open is drawn where its rider stands", () => {
	expect(asideOf(arena({}).room, CENTER)).toBe(0);
});

test("by a wall it is drawn away from it, with no jump on the way there", () => {
	let { room } = arena({});
	for (let way of [-1, 1] as const) {
		let at = { x: CENTER.x, y: 60 };
		let last = 0;
		while (fits(room, { x: at.x + way, y: at.y })) {
			at.x += way;
			let aside = asideOf(room, at);
			expect(Math.abs(aside - last)).toBeLessThanOrEqual(1);
			last = aside;
		}
		expect(last * way).toBe(-12);
	}
});
