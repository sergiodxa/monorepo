/**
 * Every statue of the gods below is well drawn in every state and every style, leaves less stone the more it is
 * broken, and takes the place of its pillar in a room and of nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Idol, IdolState } from "~/app/services/game/world/idols";

import { GODS } from "~/app/services/game/types";
import { IDOL_STATES } from "~/app/services/game/world/idols";
import { STYLE_IDS } from "~/app/services/game/world/types";

import { drawRuin, RUIN_SIZE } from "./ruined";
import { idolsLeft, withoutIdols } from "./standing";

/** A statue in the third row and the fifth column of a room. */
function idolOf(state: IdolState, more: Partial<Idol> = {}): Idol {
	return { x: 72, y: 48, god: "tyr", state, look: 3, ...more };
}

/** The first row of a drawing with something in it. */
function topOf(idol: Idol): number {
	return drawRuin(idol, "caves").grid.findIndex((row) => /[^.]/.test(row));
}

describe("the statues of the gods below", () => {
	test.each(GODS)("of %s are whole drawings in every state, wherever they are", (god) => {
		for (let state of IDOL_STATES) {
			for (let [look, style] of STYLE_IDS.entries()) {
				if ((look + GODS.indexOf(god)) % 4 !== 0) continue;
				let { grid, palette } = drawRuin(idolOf(state, { god, look }), style);
				expect(grid).toHaveLength(RUIN_SIZE.height);
				expect(new Set(grid.map((row) => row.length))).toEqual(new Set([RUIN_SIZE.width]));
				let keys = [...new Set(grid.join("").replaceAll(".", ""))];
				expect(keys.filter((key) => palette[key] === undefined)).toEqual([]);
			}
		}
	});

	test.each(GODS)("of %s stand lower the more of them is gone", (god) => {
		for (let look of [0, 1, 2, 3]) {
			let [whole, broken, shattered] = IDOL_STATES.map((state) =>
				topOf(idolOf(state, { god, look })),
			);
			expect(broken).toBeGreaterThan(whole!);
			expect(shattered).toBeGreaterThan(broken!);
		}
	});

	test("look the same every time", () => {
		expect(drawRuin(idolOf("broken"), "reef")).toEqual(drawRuin(idolOf("broken"), "reef"));
	});

	test("take the place of their own pillar, and go when something breaks it", () => {
		let idol = idolOf("overgrown");
		let pillars = [
			{ x: 64, y: 16 },
			{ x: 64, y: 32 },
			{ x: 96, y: 16 },
			{ x: 96, y: 32 },
		];
		expect(withoutIdols(pillars, [idol])).toEqual(pillars.slice(2));
		let world = { idols: [idol] } as unknown as Parameters<typeof idolsLeft>[0]["world"];
		let tiles = [".......", ".......", "....o.o"];
		expect(idolsLeft({ tiles, world })).toEqual([idol]);
		expect(idolsLeft({ tiles: [".......", ".......", "......o"], world })).toEqual([]);
	});
});
