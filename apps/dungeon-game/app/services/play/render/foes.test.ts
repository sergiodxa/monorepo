/**
 * Checks which foes are in sight: the undergrowth covers whoever waits in it, and only until it wakes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";
import { createFoe } from "~/app/services/game/floor";
import { furnishFloor } from "~/app/services/game/floors";
import { newProgress } from "~/app/services/game/start";

import { foesInSight } from "./foes";

/** A game in a forest room whose left half is undergrowth. */
function inThicket(): Game {
	let game = new Game(7, newProgress());
	game.rooms = furnishFloor(game.seed, game.progress, 12);
	game.current = 0;
	let { room } = game;
	room.world!.ground = room.tiles.map(() => '"'.repeat(10) + ".".repeat(10));
	return game;
}

test("undergrowth covers a foe that waits in it until it wakes", () => {
	let game = inThicket();
	let covered = createFoe(1, "wolf", { x: 60, y: 100 });
	let open = createFoe(2, "wolf", { x: 260, y: 100 });
	game.room.foes = [covered, open];

	expect(foesInSight(game)).toEqual([open]);
	covered.action = { kind: "hunt", time: 0 };
	expect(foesInSight(game)).toEqual([covered, open]);
});
