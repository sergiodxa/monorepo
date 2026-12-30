/**
 * What the falls of monsters leave of the sets: a king always one of theirs, a dragon and Tiamat the first time and
 * now and then once they come back, and whoever stands out on the deep floors one of the gods now and then. Only what
 * the character is missing falls, wherever they keep the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Equipment, Foe, GodId, UniqueId } from "../types";

import { isBoss } from "../foes/bosses";
import { hasName } from "../foes/state";
import { weaponOfGod } from "../gifts";
import { makeSetPiece, makeTrophy, weighted } from "../loot";
import { takenIn } from "../named/having";
import { isLone } from "../named/powers";
import { leaveGems, leaveItem } from "../pack";
import { isHead } from "../tiamat/kinds";
import { depthOf } from "../tiamat/seals";

import type { SetId } from "./kinds";

import { AGAIN, GOD_DROPS, SET_GEMS } from "./balance";
import { GOD_SETS, isDragonSet, isSetId, piecesLeftBy, piecesOf, QUEEN_SET, setOf } from "./kinds";
import { missingOf } from "./sets";

/**
 * Makes a piece of a set as its name asks: the one that already had a power keeps the rarity it always had, and those
 * of Tiamat are made for the floor she is as strong as, her weapon of the kind the character's god gives.
 */
function makeMember({ floor, progress, seed }: Game, unique: UniqueId): Equipment {
	if (isLone(unique)) return makeTrophy(seed, unique, floor);
	if (setOf(unique) !== QUEEN_SET) return makeSetPiece(seed, unique, floor);
	return makeSetPiece(seed, unique, depthOf(seed, progress.world), weaponOfGod(progress.god));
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

/**
 * Whether one that comes back some days after it falls leaves a piece this time. The day decides it, so playing the
 * same fight again from a saved game changes nothing.
 */
function isLucky({ floor, progress, seed }: Game, set: SetId, chance: number): boolean {
	return createRandom(seed).derive(`again-${set}-${floor}-${progress.day}`).bool(chance);
}

/** Leaves the next piece of a set that is missing, or gems once it is whole. */
function leaveNext(game: Game, foe: Foe, set: SetId, isFirst: boolean): void {
	let next = nextOf(game, set);
	if (next === undefined) leaveGems(game, SET_GEMS, foe);
	else if (isFirst || !isDragonSet(set) || isLucky(game, set, AGAIN.dragon)) {
		leavePiece(game, foe, next);
	}
}

/** How often a foe leaves a piece of the gods: never one like the rest, and a boss or one with a name the most. */
function chanceOf(foe: Foe): number {
	let { champion, great } = GOD_DROPS.chance;
	if (isBoss(foe.species) || hasName(foe)) return great;
	return foe.traits === undefined ? 0 : champion;
}

/**
 * The god whose piece falls: their own more often, and always once too many of the others came before. A set already
 * begun comes sooner for its second piece and its third, while its last is as hard to find as its first.
 */
function godFor(game: Game, random: Random, missing: ReadonlyMap<GodId, UniqueId[]>): GodId {
	let { god, strayPieces } = game.progress;
	let isOwnMissing = god !== null && missing.has(god);
	if (isOwnMissing && strayPieces >= GOD_DROPS.strays) return god!;
	return weighted(
		random.next(),
		[...missing].map(([one, left]) => {
			let begun = GOD_DROPS.begun[piecesOf(one).length - left.length] ?? 1;
			return [one, begun * (one === god ? GOD_DROPS.own : 1)] as const;
		}),
	);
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

/**
 * Leaves the piece of the last head of Tiamat to fall, or of the one before it when the character has that one, and
 * so on; the order the heads fell in is the choice. After her first fall it is only likely, and gems take its place
 * once the set is whole.
 */
function leaveOfQueen(game: Game, foe: Foe): void {
	let { tiamat } = game.room;
	if (tiamat?.stage !== "falls") return;
	let missing = new Set(missingOf(QUEEN_SET, takenIn(game)()));
	let kept = [...tiamat.asleep].reverse().flatMap((head) => piecesLeftBy(head));
	let next = kept.find((piece) => missing.has(piece));
	let isFirst = (game.progress.world.tiamat?.times ?? 0) <= 1;
	if (next === undefined) leaveGems(game, SET_GEMS, game.hero);
	else if (isFirst || isLucky(game, QUEEN_SET, AGAIN.queen)) leavePiece(game, foe, next);
}

/**
 * Leaves what a foe that fell keeps of its set, for whoever has one. With `isFirst` no boss had fallen on the floor
 * before, so a dragon leaves a piece for sure.
 */
export function earnSetPiece(game: Game, foe: Foe, isFirst: boolean): void {
	let { isSpawned, species } = foe;
	if (isHead(species)) {
		leaveOfQueen(game, foe);
		return;
	}
	if (isSpawned !== true && isSetId(species)) leaveNext(game, foe, species, isFirst);
	else leaveOfGods(game, foe);
}
