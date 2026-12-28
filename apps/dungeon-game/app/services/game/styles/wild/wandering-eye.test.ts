/**
 * The lid of the wandering eye, played through the steps of the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { signalOf } from "../../foes/state";

test("the lid of an eye stops a blow the eye does not stand once it is open", () => {
	let game = createFight([{ species: "wandering-eye", at: { x: 160, y: 130 } }], { awake: true });
	let eye = firstFoe(game);
	let blow = { power: 1.2, direction: { x: 0, y: -1 } };
	game.strikeFoe(eye, blow);
	expect(game.room.foes).toEqual([eye]);
	run(game, 8, { until: () => (signalOf(eye) ?? 0) > 0.5 });
	eye.armor.condition = 1;
	game.strikeFoe(eye, blow);
	expect(game.room.foes).toEqual([]);
});
