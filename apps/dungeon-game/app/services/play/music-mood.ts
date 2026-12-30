/**
 * Which music goes with each moment, read from the game alone, so the same moment always sounds the
 * same. A fight keeps its music until a few seconds after its last foe, so a pause to breathe between
 * two foes does not cut it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Foe, Room } from "~/app/services/game/types";

import { FIXED_STEP } from "~/app/services/game/balance";
import { isLair } from "~/app/services/game/floor";
import { isAwake, isBeaten, phaseOf } from "~/app/services/game/foes";
import { isBoss } from "~/app/services/game/foes/bosses";
import { darknessAt } from "~/app/services/game/time";

import type { Theme } from "./music";

/** Seconds a fight's music goes on after the last foe awake. */
export const AFTERMATH = 4;

/** What choosing the music takes from the game. */
export type Moment = Pick<Game, "encounter" | "floor" | "place" | "room">;

/** What choosing the music takes from the page: the hour the sky shows, and whether the title covers the game. */
export interface Showing {
	hour: number;
	isTitle: boolean;
}

/** The music of a moment. */
export interface Mood {
	/** What sounds now, all of it in time with each other. */
	playing: ReadonlyArray<Theme>;
	/** What may sound soon, the likeliest first, to have it ready. */
	next: ReadonlyArray<Theme>;
}

/** Seconds of play since a foe was last awake; endless away from the dungeon, where a fight is over. */
export function calmAfter(
	calm: number,
	{ place, room }: Pick<Moment, "place" | "room">,
	seconds: number,
): number {
	if (place !== "floor") return Number.POSITIVE_INFINITY;
	return room.foes.some(isAwake) ? 0 : calm + seconds;
}

/** The rock around a floor. */
export type Stratum = "caves" | "forest" | "ruins" | "forge" | "frozen" | "abyss";

/** What the music needs to know beyond the place and the hour; whatever is missing changes nothing. */
export interface Scene {
	/** The floor the character is on, which decides how near the heart of the dungeon is. */
	floor?: number;
	/** The stratum of that floor; the caves when missing. */
	stratum?: Stratum;
	/** Whether the floor is a city. */
	isCity?: boolean;
	/** Whether this is a boss's room, whose fight ends with the boss. */
	isLair?: boolean;
	/** The boss awake now, and the phase it is in, counted from 1. */
	boss?: { phase: number; phases: number } | null;
	/** Whether whoever went before is here; `isFighting` once the duel starts. */
	before?: { isFighting: boolean } | null;
	/** Whether the story has ended. */
	isEnding?: boolean;
}

/** The theme of each stratum and the fight that lies over it. */
const STRATA: Readonly<Record<Stratum, readonly [Theme, Theme]>> = {
	caves: ["dungeon", "fight"],
	forest: ["forest", "forest-fight"],
	ruins: ["ruins", "ruins-fight"],
	forge: ["forge", "forge-fight"],
	frozen: ["frozen", "frozen-fight"],
	abyss: ["abyss", "abyss-fight"],
};

/** The layers of a boss's music, one more for each phase. */
const BOSS = ["boss-1", "boss-2", "boss-3"] as const;

/** Floors from one floor city to the next; a boss waits on the one before each. */
const CITY_EVERY = 15;

/** The floor where whoever went before waits. */
const LAST_FLOOR = 75;

/** The parts of a boss's fight: until half of its life, and from there on. */
const PHASES = 2;

/** The bars of Tiamat, each with one more layer of the music of the bosses. */
const BARS = 3;

/** The heart of the dungeon, by the first floor it is heard from so clearly, the deepest first. */
const HEARTS = [
	[61, "heart-close"],
	[31, "heart-near"],
	[16, "heart-far"],
] as const;

/** The part of the fight with a boss: half of its life for most, and each of the three bars of Tiamat. */
function partOf(boss: Foe, { tiamat }: Room): NonNullable<Scene["boss"]> {
	if (tiamat !== undefined) return { phase: tiamat.phase + 1, phases: BARS };
	return { phase: phaseOf(boss) === 0 ? 1 : PHASES, phases: PHASES };
}

/**
 * What else is going on in a moment. A room made before the world had strata counts as the caves. The
 * ending is heard while the words of the great door are on the screen.
 */
export function sceneOf({ encounter, floor, room }: Omit<Moment, "place">): Scene {
	let { foes, world } = room;
	let boss = foes.find((foe) => isBoss(foe.species) && foe.species !== "forerunner");
	let before = foes.find(({ species }) => species === "forerunner");
	let isMet = before !== undefined || (world?.guardian ?? null) !== null;
	return {
		floor,
		stratum: world?.stratum ?? "caves",
		isCity: world?.kind === "city",
		isLair: (world?.boss ?? null) !== null || isLair(room),
		boss: boss !== undefined && isAwake(boss) ? partOf(boss, room) : null,
		before: isMet
			? { isFighting: before !== undefined && isAwake(before) && !isBeaten(before) }
			: null,
		isEnding: encounter?.kind === "scene" && encounter.scene === "opening",
	};
}

/** The heart as it is heard on a floor; the first stratum has only the pulse of its own theme. */
function heartOf(floor: number): Theme[] {
	let heard = HEARTS.find(([from]) => floor >= from);
	return heard === undefined ? [] : [heard[1]];
}

/** The layers of a boss: one more for each phase, and all of them in its last one. */
function layersOf({ phase, phases }: { phase: number; phases: number }): Theme[] {
	let isLast = phases > 1 && phase >= phases;
	return BOSS.slice(0, isLast ? BOSS.length : Math.max(1, phase));
}

/** The music of a floor, and what may come next on it. */
function floorMood(calm: number, scene: Scene): Mood {
	let {
		before = null,
		boss = null,
		floor = 1,
		isCity = false,
		isLair = false,
		stratum = "caves",
	} = scene;
	let [theme, fight] = STRATA[stratum];
	let heart = heartOf(floor);
	if (before !== null) {
		return {
			playing: before.isFighting ? ["before", "before-fight"] : ["before"],
			next: ["before-fight", "ending"],
		};
	}
	if (boss !== null) return { playing: layersOf(boss), next: [...BOSS, theme, ...heart] };
	if (isCity) return { playing: ["city"], next: [theme, fight, ...heart] };
	let ahead: Theme[] = floor % CITY_EVERY === CITY_EVERY - 1 ? [...BOSS] : [];
	if (floor === LAST_FLOOR) ahead = ["before", "before-fight"];
	return {
		playing:
			calm < (isLair ? FIXED_STEP : AFTERMATH) ? [theme, fight, ...heart] : [theme, ...heart],
		next: [fight, ...ahead],
	};
}

/** The theme of a place of the town at an hour; the streets change halfway through dusk and dawn. */
function themeOf(place: Exclude<Moment["place"], "floor">, hour: number): Theme {
	if (place === "town") return darknessAt(hour) > 0.5 ? "night" : "town";
	return "indoors";
}

/**
 * The music of a moment.
 *
 * @param calm What {@link calmAfter} gives.
 * @param scene What else is going on, which the game itself tells when missing.
 */
export function moodOf(
	moment: Moment,
	calm: number,
	{ hour, isTitle }: Showing,
	scene: Scene = sceneOf(moment),
): Mood {
	let { place } = moment;
	let streets = themeOf("town", hour);
	let floor = floorMood(calm, scene);
	if (isTitle) {
		let first = place === "floor" ? floor.playing[0]! : themeOf(place, hour);
		return { playing: ["title"], next: [first, streets] };
	}
	if (scene.isEnding === true) return { playing: ["ending"], next: ["title"] };
	if (place === "floor") return { ...floor, next: [...floor.next, streets] };
	return {
		playing: [themeOf(place, hour)],
		next: [streets, "dungeon", "indoors", "fight"],
	};
}
