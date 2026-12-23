/**
 * Checks that the bubbles of the foes that notice the character can always be read: over every
 * species, away from the panels of the screen, and apart from each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Foe, FoeSpecies } from "~/app/services/game/types";

import { createFoe } from "~/app/services/game/floor";

import { BUBBLE, placeBubbles } from "./bubbles";

const SCREEN = { left: 0, top: 0, right: 320, bottom: 200 };
const ORIGIN = { x: 0, y: 4 };
const PANELS = [
	{ left: 0, top: 0, right: 154, bottom: 16 },
	{ left: 286, top: 0, right: 320, bottom: 44 },
];

/** A foe that has just noticed the character. */
function awake(species: FoeSpecies, x: number, y: number, more: Partial<Foe> = {}): Foe {
	return { ...createFoe(1, species, { x, y }), noticed: 0.5, ...more };
}

describe("placeBubbles", () => {
	test("only a foe that has just noticed the character has one", () => {
		let calm = awake("skeleton", 100, 100, { noticed: 0 });

		expect(placeBubbles([calm], ORIGIN, SCREEN, PANELS)).toEqual([]);
	});

	test.each(["skeleton", "archer", "guard", "bat"] as const)(
		"goes over the head of a %s, higher when it is strong",
		(species) => {
			let [plain] = placeBubbles([awake(species, 160, 120)], ORIGIN, SCREEN, PANELS);
			let strong = awake(species, 160, 120, { strong: true });
			let [large] = placeBubbles([strong], ORIGIN, SCREEN, PANELS);

			expect(plain!.y + BUBBLE.height).toBeLessThan(124 - 18);
			expect(plain!.tail).toBe(160);
			expect(large!.y).toBeLessThan(plain!.y);
		},
	);

	test("stays on the screen and out from under the panels", () => {
		for (let x of [24, 160, 280, 296]) {
			let foe = awake("guard", x, 70, { strong: true });
			let { x: left, y: top } = placeBubbles([foe], ORIGIN, SCREEN, PANELS)[0]!;

			expect(top).toBeGreaterThanOrEqual(0);
			expect(left).toBeGreaterThanOrEqual(0);
			let isUnder = PANELS.some(
				(panel) => left < panel.right && left + BUBBLE.width > panel.left && top < panel.bottom,
			);
			expect(isUnder, `at ${x}`).toBe(false);
		}
	});

	test("the ones of foes that wake up side by side do not cover each other", () => {
		let foes = [awake("skeleton", 150, 100), awake("bat", 156, 98), awake("archer", 162, 101)];

		let bubbles = placeBubbles(foes, ORIGIN, SCREEN, PANELS);

		for (let [index, one] of bubbles.entries()) {
			for (let other of bubbles.slice(index + 1)) {
				let apart =
					Math.abs(one.x - other.x) >= BUBBLE.width || Math.abs(one.y - other.y) >= BUBBLE.height;
				expect(apart).toBe(true);
			}
		}
	});
});
