/**
 * The elementals that come when their lord calls: they are worth a small crystal and nothing else, so calling more is
 * never good for whoever fights it, and they go away with it once the character leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, FoeSpecies, Vector } from "../types";

import { bring, placesAround } from "../foes/perform";
import { isBlocked } from "../movement";

import { BESIDE } from "./balance";

/**
 * Where the elementals a lord calls come: one at each side of it, so all of them are seen, and next to it when a wall
 * or the character leaves no room there.
 */
function placesBeside(game: Game, lord: Foe): Vector[] {
	let { hero } = game;
	let isFree = (at: Vector) =>
		!isBlocked(game, at) && Math.hypot(at.x - hero.x, at.y - hero.y) > BESIDE.clear;
	let sides = [-BESIDE.across, BESIDE.across].flatMap((across) => {
		let rows = BESIDE.rows.map((down) => ({ x: lord.x + across, y: lord.y + down }));
		return rows.filter(isFree).slice(0, 1);
	});
	return [...sides, ...placesAround(game, lord)];
}

/** Brings the elementals a lord calls, which give little and go away with the character. */
export function callServants(game: Game, lord: Foe, brings: ReadonlyArray<FoeSpecies>): void {
	let { room } = game;
	let places = placesBeside(game, lord);
	let before = room.foes.length;
	bring(
		game,
		brings.map((species, index) => ({ at: places[index] ?? lord, species })),
	);
	for (let servant of room.foes.slice(before)) {
		servant.isSpawned = true;
		servant.serves = true;
		game.emit("emerged", servant);
	}
}
