/**
 * What the falls of monsters leave of the sets: always from whom the set belongs to, and only what the character is
 * still missing, wherever they keep the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, UniqueId } from "../types";

import { isKing } from "../kings/kinds";
import { makeSetPiece } from "../loot";
import { takenIn } from "../named/having";
import { leaveGems, leaveItem } from "../pack";

import type { SetId } from "./kinds";

import { SET_GEMS } from "./balance";
import { missingOf } from "./sets";

/** How far below whoever fell a piece lies, in pixels, so it shows apart from everything else. */
const BELOW = 14;

/** Leaves a piece on the floor and tells of it. */
function leavePiece(game: Game, foe: Foe, unique: UniqueId): void {
	let item = makeSetPiece(game.seed, unique, game.floor);
	leaveItem(game, item, { x: foe.x, y: foe.y + BELOW });
	game.emit("set-piece", foe, { item });
}

/** Leaves the next piece of a set that is missing, the crown before the jewel, or gems once it is whole. */
function leaveNext(game: Game, foe: Foe, set: SetId): void {
	let [next] = missingOf(set, takenIn(game)());
	if (next === undefined) leaveGems(game, SET_GEMS, foe);
	else leavePiece(game, foe, next);
}

/** Leaves what a foe that fell keeps of its set, for whoever has one. */
export function earnSetPiece(game: Game, foe: Foe): void {
	let { isSpawned, species } = foe;
	if (isSpawned !== true && isKing(species)) leaveNext(game, foe, species);
}
