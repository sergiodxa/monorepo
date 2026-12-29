/**
 * What the falls of monsters leave of the sets: a king and a dragon always one of theirs, and any monster of the deep
 * floors one of the gods now and then. Only what the character is still missing falls, wherever they keep the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Equipment, Foe, GodId, UniqueId } from "../types";

import { isStronger } from "../foes/state";
import { makeSetPiece, makeTrophy } from "../loot";
import { takenIn } from "../named/having";
import { isLone } from "../named/powers";
import { leaveGems, leaveItem } from "../pack";

import type { SetId } from "./kinds";

import { GOD_DROPS, SET_GEMS } from "./balance";
import { GOD_SETS, isDragonSet, isSetId } from "./kinds";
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

/** How often a foe leaves a piece of the gods: a common one, or one that is harder to bring down. */
function chanceOf(foe: Foe): number {
	let { common, strong } = GOD_DROPS.chance;
	return isStronger(foe) || foe.rare ? strong : common;
}

/** The god whose piece falls: their own more often, and always once too many of the others came before. */
function godFor(game: Game, random: Random, missing: ReadonlyMap<GodId, UniqueId[]>): GodId {
	let { god, strayPieces } = game.progress;
	let isOwnMissing = god !== null && missing.has(god);
	if (isOwnMissing && strayPieces >= GOD_DROPS.strays) return god!;
	let others = [...missing.keys()];
	let own = isOwnMissing ? Array.from({ length: GOD_DROPS.own - 1 }, () => god!) : [];
	return random.pick([...others, ...own]);
}

/**
 * Leaves a piece of the sets of the gods now and then, of those the character does not have. Each room counts its foes
 * from one, so the room is part of what each foe's luck comes from.
 */
function leaveOfGods(game: Game, foe: Foe): void {
	let { floor, progress, seed } = game;
	if (floor < GOD_DROPS.from || !isOfTheFloor(foe)) return;
	let who = `${progress.made}-${floor}-${game.current}-${foe.id}`;
	let random = createRandom(seed).derive(`god-piece-${who}`);
	if (!random.bool(chanceOf(foe))) return;
	let had = takenIn(game)();
	let missing = new Map(
		GOD_SETS.map((god) => [god, missingOf(god, had)] as const).filter(
			([, left]) => left.length > 0,
		),
	);
	if (missing.size === 0) return;
	let god = godFor(game, random, missing);
	progress.strayPieces = god === progress.god ? 0 : progress.strayPieces + 1;
	leavePiece(game, foe, random.pick(missing.get(god)!));
}

/** Whether a foe was waiting on the floor, so calling more of them never brings more pieces. */
function isOfTheFloor({ isDummy, isHorde, isSmall, isSpawned, serves }: Foe): boolean {
	return [isDummy, isHorde, isSmall, isSpawned, serves].every((is) => is !== true);
}

/** Leaves what a foe that fell keeps of its set, for whoever has one. */
export function earnSetPiece(game: Game, foe: Foe): void {
	let { isSpawned, species } = foe;
	if (isSpawned !== true && isSetId(species)) leaveNext(game, foe, species);
	else leaveOfGods(game, foe);
}
