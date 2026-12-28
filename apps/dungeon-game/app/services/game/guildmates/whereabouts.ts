/**
 * Where each adventurer of the Guild spends a day: the streets, the church, the Guild, or a safe zone or a
 * city below. One answer covers everyone, so nobody is ever in two places, and it holds until the next
 * morning because it reads only the seed, the day and the floor the character had reached by then.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { BoardProgress } from "../companions/board";
import type { AdventurerId } from "../economy/state";
import type { Progress } from "../types";

import { GUILDMATES_AT } from "../balance";
import { postedToday } from "../companions/board";
import { ADVENTURERS } from "../economy/state";
import { DEPTHS } from "../world/balance";
import { hasSafeZone, isCity } from "../world/strata";

import type { GuildmateId } from "./cast";

import { guildOf } from "./cast";
import { absentToday } from "./lost";

/** The place somebody spends a day in. */
export type Place =
	| { kind: "street" }
	| { kind: "church" }
	| { kind: "guild" }
	| { kind: "below"; floor: number };

/** What decides where everyone is. */
export interface Calendar {
	seed: number;
	day: number;
	/** The deepest floor the character had reached when the day began. */
	reach: number;
	/** Whoever is nowhere to be met, and leaves everybody else where they were. */
	absent?: GuildmateId | null;
	/** Whoever is hired by the character, who waits for them or is with them and so is nowhere else. */
	away?: ReadonlyArray<GuildmateId>;
	/** Whoever stays at the Guild today: the ones on its notice board, and those who rest there. */
	posted?: ReadonlyArray<GuildmateId>;
	/** How many gods the playthrough began with, which tells who is in its Guild; all of them by default. */
	gods?: number;
}

/** How drawn somebody is to each place, against the others. */
interface Habits {
	street: number;
	guild: number;
	below: number;
	/** A floor they never set foot on. */
	avoids?: number;
}

/** Ragnar never goes far, Bosco and Sunna live below, and Tadeo keeps away from one city. */
const HABITS: Readonly<Record<GuildmateId, Habits>> = {
	"adventurer-1": { street: 5, guild: 4, below: 0 },
	"adventurer-2": { street: 4, guild: 2, below: 2 },
	"adventurer-3": { street: 5, guild: 2, below: 1 },
	"adventurer-4": { street: 2, guild: 5, below: 2 },
	"adventurer-5": { street: 2, guild: 2, below: 5 },
	"adventurer-6": { street: 4, guild: 2, below: 4 },
	"adventurer-7": { street: 4, guild: 3, below: 2, avoids: DEPTHS.stratum },
	"adventurer-8": { street: 1, guild: 2, below: 5 },
	"adventurer-9": { street: 5, guild: 3, below: 1 },
	"adventurer-10": { street: 1, guild: 4, below: 3 },
	"adventurer-11": { street: 5, guild: 2, below: 2 },
	"adventurer-12": { street: 5, guild: 3, below: 2 },
	"adventurer-13": { street: 4, guild: 2, below: 4 },
	"adventurer-14": { street: 2, guild: 3, below: 4 },
	"adventurer-15": { street: 3, guild: 3, below: 3 },
	"adventurer-16": { street: 3, guild: 3, below: 4 },
	"adventurer-17": { street: 4, guild: 2, below: 3 },
	"adventurer-18": { street: 3, guild: 2, below: 4 },
	"adventurer-19": { street: 5, guild: 3, below: 3 },
	"adventurer-20": { street: 3, guild: 4, below: 3 },
	"adventurer-21": { street: 4, guild: 2, below: 4 },
};

/** How many people a floor without foes has room for, besides whoever works there. */
export function roomOn(floor: number): number {
	return isCity(floor) ? GUILDMATES_AT.city : GUILDMATES_AT.safeZone;
}

/** The safe floors around the deepest one reached, where the character is likely to pass. */
function floorsNear(reach: number): number[] {
	let { above, ahead } = GUILDMATES_AT.near;
	let floors: number[] = [];
	for (let floor = DEPTHS.safeEvery; floor <= reach + ahead; floor += DEPTHS.safeEvery) {
		if (floor >= reach - above && (hasSafeZone(floor) || isCity(floor))) floors.push(floor);
	}
	return floors;
}

/** The adventurers praying in the church on a day: none, one or two. */
export function whoPrays(
	seed: number,
	day: number,
	{ absent = null, away = [], gods, posted = [] }: Partial<Calendar> = {},
): GuildmateId[] {
	return prayersOf(seed, day, guildOf(gods)).filter(
		(id) => id !== absent && !away.includes(id) && !posted.includes(id),
	);
}

/** Whoever would pray on a day with everybody around. */
function prayersOf(seed: number, day: number, guild: ReadonlyArray<GuildmateId>): GuildmateId[] {
	let random = createRandom(seed).derive(`prayers-${day}`);
	let { another, someone } = GUILDMATES_AT.church;
	if (!random.bool(someone)) return [];
	let first = random.pick(guild);
	if (!random.bool(another)) return [first];
	return [first, random.pick(guild.filter((one) => one !== first))];
}

/** One of the places somebody goes to, by how drawn they are to each. */
function choose(
	random: SeededRandom,
	{ below, guild, street }: Habits,
): "street" | "guild" | "below" {
	let roll = random.float(0, street + guild + below);
	if (roll < street) return "street";
	return roll < street + guild ? "guild" : "below";
}

/** Whether somebody is one of the three who bring the news. */
function isNewsBearer(id: GuildmateId | null): boolean {
	return ADVENTURERS.some((one) => one === id);
}

/**
 * Where everyone is today. A place that is full sends whoever comes next to the streets, and of the three
 * who bring the news one at most is below or absent, so the town never goes without them. Whoever is
 * absent or hired has no place at all.
 */
export function whereabouts({
	absent = null,
	away = [],
	day,
	gods,
	posted = [],
	reach,
	seed,
}: Calendar): ReadonlyMap<GuildmateId, Place> {
	let random = createRandom(seed).derive(`whereabouts-${day}`);
	let praying = whoPrays(seed, day, { gods });
	let places = new Map<GuildmateId, Place>();
	let floors = floorsNear(reach);
	let busy = new Set([absent, ...away, ...posted].filter(isNewsBearer));
	let taken = { guild: posted.length, below: 0, news: busy.size };
	let crowd = new Map<number, number>();
	for (let id of random.shuffle(guildOf(gods))) {
		let habits = HABITS[id];
		let place = choose(random, habits);
		let floor = random.pick(floors);
		if (id === absent || away.includes(id)) continue;
		places.set(id, { kind: "street" });
		if (posted.includes(id)) places.set(id, { kind: "guild" });
		else if (praying.includes(id)) places.set(id, { kind: "church" });
		else if (place === "guild" && taken.guild < GUILDMATES_AT.guild) {
			taken.guild++;
			places.set(id, { kind: "guild" });
		} else if (place === "below" && taken.below < GUILDMATES_AT.below) {
			let isNews = isNewsBearer(id);
			let here = crowd.get(floor) ?? 0;
			if (floor === habits.avoids || here >= roomOn(floor) || (isNews && taken.news > 0)) continue;
			taken.below++;
			if (isNews) taken.news++;
			crowd.set(floor, here + 1);
			places.set(id, { kind: "below", floor });
		}
	}
	return places;
}

/** The calendar of a playthrough today. */
export function calendarOf(
	seed: number,
	progress: BoardProgress & Pick<Progress, "jobs">,
): Calendar {
	let { day, deepest, jobs, world } = progress;
	let { away, guild } = postedToday(seed, progress);
	return {
		seed,
		day,
		reach: jobs.depth ?? deepest,
		absent: absentToday(progress),
		away,
		posted: guild,
		gods: world.gods,
	};
}

/** Whoever brings news and is out of the town or busy today, whose part another one of them takes meanwhile. */
export function awayToday(calendar: Calendar): AdventurerId[] {
	let places = whereabouts(calendar);
	return ADVENTURERS.filter(
		(id) => (places.get(id)?.kind ?? "below") === "below" || calendar.posted?.includes(id),
	);
}
