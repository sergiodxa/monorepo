/**
 * What the falls of monsters leave of the sets: always from whom the set belongs to, and only what the character is
 * still missing, wherever they keep the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Equipment, Foe, UniqueId } from "../types";

import { makeSetPiece, makeTrophy } from "../loot";
import { takenIn } from "../named/having";
import { isLone } from "../named/powers";
import { leaveGems, leaveItem } from "../pack";

import type { SetId } from "./kinds";

import { SET_GEMS } from "./balance";
import { isDragonSet, isSetId } from "./kinds";
import { missingOf } from "./sets";

/** Makes a piece of a set as its name asks: the one that already had a power keeps the rarity it always had. */
function makeMember(game: Game, unique: UniqueId): Equipment {
	let make = isLone(unique) ? makeTrophy : makeSetPiece;
	return make(game.seed, unique, game.floor);
}

/** How far below whoever fell a piece lies, in pixels, so it shows apart from everything else. */
const BELOW = 14;

/** Leaves a piece on the floor and tells of it. */
function leavePiece(game: Game, foe: Foe, unique: UniqueId): void {
	let item = makeMember(game, unique);
	leaveItem(game, item, { x: foe.x, y: foe.y + BELOW });
	game.emit("set-piece", foe, { item });
}

/** The piece of its set a foe leaves: the crown of a king before its jewel, and any that is missing of a dragon. */
function nextOf(game: Game, set: SetId): UniqueId | undefined {
	let missing = missingOf(set, takenIn(game)());
	if (!isDragonSet(set) || missing.length === 0) return missing[0];
	return createRandom(game.seed).derive(`set-${set}-${missing.length}`).pick(missing);
}

/** Leaves the next piece of a set that is missing, or gems once it is whole. */
function leaveNext(game: Game, foe: Foe, set: SetId): void {
	let next = nextOf(game, set);
	if (next === undefined) leaveGems(game, SET_GEMS, foe);
	else leavePiece(game, foe, next);
}

/** Leaves what a foe that fell keeps of its set, for whoever has one. */
export function earnSetPiece(game: Game, foe: Foe): void {
	let { isSpawned, species } = foe;
	if (isSpawned !== true && isSetId(species)) leaveNext(game, foe, species);
}
