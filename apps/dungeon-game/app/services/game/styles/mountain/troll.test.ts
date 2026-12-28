/**
 * The troll, played through the steps of the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../../../test/foes";

import { HEALING } from "./troll";

test("the troll closes its wounds when nobody hits it, unless it burns", () => {
	function healed(burning: number): number {
		let game = createFight([{ species: "troll", at: { x: 40, y: 40 } }]);
		let troll = firstFoe(game);
		troll.life = 1;
		run(game, HEALING.after + 2, {
			until: () => {
				if (burning > 0) troll.burning = burning;
				return false;
			},
		});
		return troll.life;
	}
	expect(healed(0)).toBeGreaterThan(1.2);
	expect(healed(1)).toBeLessThanOrEqual(1);
});
