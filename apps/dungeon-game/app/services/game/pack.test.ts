/**
 * What is left on the floor can always be picked up: whatever would land inside of a wall lies on the ground closest
 * to it instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { goDown, readyProgress } from "../../test/game";

import { Game } from "./engine";
import { isSolid } from "./floor";
import { plainWeapon } from "./gear";
import { leaveItem } from "./pack";

/** A character on the first floor. */
function below(): Game {
	let game = new Game(1, readyProgress());
	goDown(game);
	return game;
}

test("an item that would land inside of a wall lies beside it", () => {
	let game = below();
	let { x, y } = leaveItem(game, plainWeapon("one", "iron", "long-sword"), { x: 279, y: 189 });

	expect(isSolid(game.room, x, y)).toBe(false);
	expect(Math.hypot(x - 279, y - 189)).toBeLessThan(60);
});

test("one that lands on the floor stays right there", () => {
	let game = below();

	expect(
		leaveItem(game, plainWeapon("one", "iron", "long-sword"), { x: 160, y: 120 }),
	).toMatchObject({
		x: 160,
		y: 120,
	});
});
