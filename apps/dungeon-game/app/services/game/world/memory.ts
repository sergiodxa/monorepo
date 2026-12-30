/**
 * What a playthrough remembers of the dungeon, from its first day: a new one, one from before the
 * strata existed, the cities it reached, the boss that fell and the blessing of a city's church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "../types";

import { GODS } from "../types";

import type { MaybeWorld } from "./geometry";
import type { Cemetery, StoryProgress, WorldProgress } from "./types";

import { FAVOR } from "./balance";

/** How many gods there were while a playthrough said nothing of them. */
export const FIRST_GODS = 3;

/** The story before a word of it is heard. */
export function noStory(): StoryProgress {
	return { fragments: [], truths: [], guardian: "unmet", opened: null, visits: 0 };
}

/** How a playthrough starts. */
export interface NewWorld {
	seed: number;
	/** A name no other playthrough has, which is what keeps a dead one shut. */
	run: string;
	hardcore?: boolean;
	/** The playthroughs that ended before it, one of which may have left a grave on this seed. */
	cemetery?: Cemetery;
}

/** The memory of a playthrough that starts now, with the grave its seed holds. */
export function newWorld({ cemetery, hardcore = false, run, seed }: NewWorld): WorldProgress {
	let grave = cemetery?.graves.find((one) => one.seed === seed) ?? null;
	return {
		...oldWorld(),
		charted: 0,
		squared: 0,
		hung: 0,
		branched: 0,
		gods: GODS.length,
		run,
		hardcore,
		grave: structuredClone(grave),
	};
}

/**
 * The memory of a playthrough saved before the strata. How deep it had gone is in the rest of the save,
 * so `charted`, `squared`, `hung` and `branched` wait for {@link settleWorld}.
 */
export function oldWorld(): WorldProgress {
	return {
		charted: null,
		squared: null,
		hung: null,
		branched: null,
		run: "",
		hardcore: false,
		over: false,
		gods: FIRST_GODS,
		maps: [],
		cities: [],
		blessing: null,
		bosses: [],
		trophies: [],
		lords: [],
		tiamat: null,
		grave: null,
		story: noStory(),
	};
}

/**
 * Settles what an old playthrough had already seen: the floors it charted as caves, and those with rectangles for
 * rooms, a hall under the safe zone or only dead ends, which stay as they were for good. `promised` are floors where something already waits for the
 * character at a place of a room, which stay too. One settled before keeps what it has however deep it goes later.
 */
export function settleWorld(
	world: WorldProgress,
	deepest: number,
	promised: ReadonlyArray<number> = [],
): WorldProgress {
	let { branched, charted, hung, squared } = world;
	if ([branched, charted, hung, squared].every((one) => one !== null)) return world;
	let known = Math.max(deepest, ...promised);
	return {
		...world,
		charted: charted ?? deepest,
		squared: squared ?? known,
		hung: hung ?? known,
		branched: branched ?? known,
	};
}

/** Remembers a city the character has set foot in, for the transport down to it. */
export function visitCity(world: WorldProgress, floor: number): WorldProgress {
	if (world.cities.includes(floor)) return world;
	return { ...world, cities: [...world.cities, floor].sort((one, other) => one - other) };
}

/** Adds the rooms walked on a floor to what the map remembers of it. */
export function chartRooms(
	world: WorldProgress,
	floor: number,
	walked: ReadonlyArray<number>,
): WorldProgress {
	let before = world.maps.find((map) => map.floor === floor)?.rooms ?? [];
	let rooms = [...new Set([...before, ...walked])].sort((one, other) => one - other);
	if (rooms.length === before.length) return world;
	let others = world.maps.filter((map) => map.floor !== floor);
	return { ...world, maps: [...others, { floor, rooms }] };
}

/** Whether someone in this room sells the trips, home and down. */
export function hasCarrier({ world }: MaybeWorld): boolean {
	return world?.fixtures.some(({ kind }) => kind === "carrier") ?? false;
}

/** The floors the transport goes down to, from the nearest one, leaving out the one it leaves from. */
export function destinationsFrom(world: WorldProgress, floor: number): number[] {
	return world.cities.filter((city) => city > floor);
}

/** Remembers the day a boss fell, which is when its time away begins. */
export function noteBoss(world: WorldProgress, floor: number, day: number): WorldProgress {
	let others = world.bosses.filter((boss) => boss.floor !== floor);
	return { ...world, bosses: [...others, { floor, day }] };
}

/** Whether a boss has never fallen, so its best reward is still to be given. */
export function isFirstDefeat(world: WorldProgress, floor: number): boolean {
	return world.bosses.every((boss) => boss.floor !== floor);
}

/** Receives the blessing of a city's god, in place of any other, until the character is home. */
export function receiveBlessing(world: WorldProgress, god: GodId): WorldProgress {
	return { ...world, blessing: { god } };
}

/** Comes back home, where the blessing of the road ends. */
export function comeHome(world: WorldProgress): WorldProgress {
	return world.blessing === null ? world : { ...world, blessing: null };
}

/**
 * How strongly a god favors the character, to multiply that god's blessing by: nothing without theirs,
 * the most when the offering was to the god they worship.
 */
export function favorOf(
	{ blessing }: Pick<WorldProgress, "blessing">,
	own: GodId | null,
	god: GodId,
): number {
	let isBlessed = blessing?.god === god;
	if (own === god) return isBlessed ? FAVOR.blessed : FAVOR.own;
	return isBlessed ? FAVOR.other : 0;
}
