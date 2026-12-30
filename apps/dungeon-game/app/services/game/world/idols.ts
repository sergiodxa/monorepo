/**
 * The statues of the gods left in the rooms of the dungeon: overgrown, broken or shattered. Each takes the place
 * of a pillar the room already had, so the way through a room and everything the seed put in it stay the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { GodId, Vector } from "../types";

import { GODS } from "../types";

import type { MaybeWorld } from "./geometry";
import type { RoomKind, StyleId } from "./types";

import { IDOLS } from "./balance";
import { TILE } from "./geometry";

/** What time left of a statue: all of it under plants, a part of it, or almost nothing. */
export const IDOL_STATES = ["overgrown", "broken", "shattered"] as const;

/** One of the states of a statue. */
export type IdolState = (typeof IDOL_STATES)[number];

/** A statue of a god, by the middle of the foot of the pillar it stands in the place of. */
export interface Idol extends Vector {
	god: GodId;
	state: IdolState;
	/** Picks where it broke and what grew where, so two of one god are never the same. */
	look: number;
}

/** The kinds of room a statue can be in: the ones with common pillars, since the pillars of a boss are cover to count on. */
const KINDS: ReadonlySet<RoomKind> = new Set<RoomKind>([
	"combat",
	"hazard",
	"nest",
	"quiet",
	"champion",
	"hall",
]);

/** The styles with none: the statues of the Labyrinth are its own, and one of them may be a gargoyle. */
const WITHOUT: ReadonlySet<StyleId> = new Set<StyleId>(["labyrinth"]);

/** The pillars of a room apart from any other, with free floor on both sides and nothing to use close by, by the middle of their foot. */
function pedestalsIn({ fixtures, tiles, world }: MaybeWorld): Vector[] {
	let used = [...fixtures, ...(world?.fixtures ?? [])];
	return tiles.flatMap((line, row) =>
		Array.from(line).flatMap((sign, column): Vector[] => {
			let at = { x: (column + 0.5) * TILE, y: (row + 1) * TILE };
			let isOpen = line[column - 1] === "." && line[column + 1] === ".";
			let isStacked = tiles[row - 1]?.[column] === "o" || tiles[row + 1]?.[column] === "o";
			let isAlone = sign === "o" && isOpen && !isStacked;
			let isClear = used.every(({ x, y }) => Math.hypot(x - at.x, y - at.y) >= IDOLS.clear);
			return isAlone && isClear ? [at] : [];
		}),
	);
}

/** The statues of one room, all of the same god, or none. */
function idolsIn(room: MaybeWorld, gods: number, random: SeededRandom): Idol[] {
	let god = random.pick(GODS.slice(0, Math.max(gods, IDOLS.gods)));
	let isChosen = random.bool(IDOLS.chance);
	let places = random.shuffle(pedestalsIn(room));
	let count = random.bool(IDOLS.pair) ? 2 : 1;
	if (!isChosen) return [];
	return places.slice(0, count).map((at) => ({
		...at,
		god,
		state: random.pick(IDOL_STATES),
		look: random.int(0, 999),
	}));
}

/**
 * Leaves the statues of a finished floor, from a stream of their own for each room. `gods` is how many of the gods
 * the playthrough began with, so its statues stay the same when the game gets another.
 */
export function leaveIdols(
	seed: number,
	{ floor, gods }: { floor: number; gods: number },
	rooms: ReadonlyArray<MaybeWorld>,
): void {
	for (let room of rooms) {
		let { id, world } = room;
		if (world === undefined || !KINDS.has(world.kind) || WITHOUT.has(world.style)) continue;
		let idols = idolsIn(room, gods, createRandom(seed).derive(`idols-${floor}-${id}`));
		if (idols.length > 0) world.idols = idols;
	}
}
