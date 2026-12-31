/**
 * The cracks of whoever is made of something hard: they open as the life goes down, never on flesh, and every
 * drawing of them is well formed and larger than the one before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { FoeSpecies } from "~/app/services/game/types";

import { createFoe } from "~/app/services/game/foes/create";
import { fullLifeOf } from "~/app/services/game/foes/state";
import { CRACK_STEPS, CRACKED, drawCracks } from "~/resources/art/creatures/cracks";

import { crackStepOf } from "./cracks";

/** How far the cracks of a foe are with some of its life left. */
function stepAt(species: FoeSpecies, share: number): number {
	let foe = createFoe(1, species, { x: 100, y: 100 }, { floor: 59 });
	foe.life = fullLifeOf(foe) * share;
	return crackStepOf(foe);
}

test("a boss of bronze cracks more at each quarter of its bar, and at half as it roars", () => {
	expect([1, 0.8, 0.75, 0.5, 0.25, 0].map((share) => stepAt("talos", share))).toEqual([
		0, 0, 1, 2, 3, 3,
	]);
});

test.each(["minotaur", "fafnir", "goblin", "gnome", "skeleton", "treant"] as const)(
	"%s never cracks",
	(species) => {
		expect(stepAt(species, 0.1)).toBe(0);
		expect(drawCracks(species, CRACK_STEPS)).toBeNull();
	},
);

describe.each(Object.keys(CRACKED) as FoeSpecies[])("%s", (species) => {
	test("whole has no cracks, and each step has more than the one before", () => {
		expect(stepAt(species, 1)).toBe(0);
		let before = 0;
		for (let step = 1; step <= CRACK_STEPS; step++) {
			let { body, light } = drawCracks(species, step)!;
			let drawn = [body, light].flatMap((bitmap) => {
				if (bitmap === null) return [];
				expect([bitmap.width, bitmap.height]).toEqual([body.width, body.height]);
				let { data } = bitmap.toImage();
				return Array.from({ length: bitmap.pixelCount }, (_, at) => data[at * 4 + 3]!);
			});
			let solid = drawn.filter((alpha) => alpha > 0);
			expect(new Set(solid)).toEqual(new Set([255]));
			expect(solid.length).toBeGreaterThan(before);
			before = solid.length;
		}
	});
});
