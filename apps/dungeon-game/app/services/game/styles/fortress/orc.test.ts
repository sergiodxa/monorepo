/**
 * The orc, played through the steps of the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../../../test/foes";

test("the orc opens the way for its chop with a push", () => {
	let game = createFight([{ species: "orc", at: { x: 160, y: 100 } }], { awake: true });
	let orc = firstFoe(game);
	let moves: string[] = [];
	run(game, 5, {
		until: () => {
			if (orc.action.kind === "windup") moves.push(orc.action.move ?? "");
			return moves.at(-1) === "chop";
		},
	});
	expect([...new Set(moves)]).toEqual(["shove", "chop"]);
});
