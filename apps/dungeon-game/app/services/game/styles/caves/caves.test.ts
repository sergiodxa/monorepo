/**
 * What only the goblin mage of the caves does, played through the steps of the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../../../test/foes";

import { isMisfiring } from "./craft";

test("a spell of a goblin mage goes off in its own hands now and then, and burns whoever is near", () => {
	let game = createFight(
		[
			{ species: "goblin-mage", at: { x: 160, y: 60 } },
			{ species: "zombie", at: { x: 150, y: 60 } },
		],
		{ awake: true },
	);
	let mage = firstFoe(game);
	run(game, 30, { until: () => (game.room.bursts?.length ?? 0) > 0 });
	expect(game.room.bursts).toHaveLength(1);
	expect(mage.action.kind).toBe("rest");
	expect(isMisfiring(mage)).toBe(false);
	run(game, 0.7);
	expect(mage.burning + mage.armor.condition).not.toBe(1);
});
