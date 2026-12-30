/**
 * The notice board of the Guild: who offers their company on a day. The seed and the day decide it alone, so
 * whoever is on it can be counted as being at the Guild until the next morning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { AdventurerId } from "../economy/state";
import type { GuildmateId } from "../guildmates/cast";
import type { Progress } from "../types";

import { ADVENTURERS } from "../economy/state";
import { guildOf, isGuildmate } from "../guildmates/cast";
import { absentToday } from "../guildmates/lost";
import { othersBelow } from "../guildmates/others/state";
import { hasStanding } from "../reputation";
import { isGuardianHome } from "../world/story";

import type { CompanionId } from "./cast";

import { BOARD, PLACES } from "./balance";

/** What the board reads of a playthrough. */
export type BoardProgress = Pick<
	Progress,
	"company" | "day" | "deepest" | "guildmates" | "reputation" | "world"
>;

/**
 * How many companions the character can have at once: none before their first trip, one after it, and two
 * once the town thinks well of them.
 */
export function placesOpen(progress: Pick<Progress, "deepest" | "reputation">): number {
	if (progress.deepest < 1) return 0;
	return hasStanding(progress as Progress, "good") ? PLACES.companions : 1;
}

/** Whether somebody is one of the three who bring the news. */
function isNewsBearer(id: GuildmateId | null): boolean {
	return ADVENTURERS.some((one) => one === id);
}

/** Whether somebody is recovering at the Guild from the trip they were carried home from. */
export function isResting(
	{ company, day }: Pick<Progress, "company" | "day">,
	who: CompanionId,
): boolean {
	return company.resting.some((one) => one.who === who && day < one.until);
}

/**
 * The names the board had this morning. Whoever was hired or carried home later in the day is still among
 * them, so the rest of the Guild stays where it was; there is no board before the first trip.
 */
function namesPosted(seed: number, progress: BoardProgress): GuildmateId[] {
	let { company, day, world } = progress;
	if (placesOpen(progress) === 0) return [];
	let absent = absentToday(progress);
	let below = othersBelow(progress);
	let isBusy = (id: GuildmateId) =>
		id === absent ||
		below.includes(id) ||
		company.hired.some(({ day: since, who }) => who === id && since < day) ||
		company.resting.some(({ from, until, who }) => who === id && from < day && day < until);
	let random = createRandom(seed).derive(`company-${day}`);
	let count = random.int(BOARD.least, BOARD.most);
	let news = guildOf(world.gods).filter((id) => isNewsBearer(id) && isBusy(id)).length;
	let names: GuildmateId[] = [];
	for (let id of random.shuffle(guildOf(world.gods))) {
		if (names.length === count) break;
		if (isBusy(id) || (isNewsBearer(id) && news >= BOARD.news)) continue;
		if (isNewsBearer(id)) news++;
		names.push(id);
	}
	return names;
}

/**
 * Who offers their company today and can still be hired, in the order of the board. The one who went before
 * has a paper below the others every day since they came home.
 */
export function namesToday(seed: number, progress: BoardProgress): CompanionId[] {
	let hired = progress.company.hired.map(({ who }) => who);
	let posted: CompanionId[] = namesPosted(seed, progress);
	return [...posted, ...(isGuardianHome(progress.world) ? (["noa"] as const) : [])].filter(
		(id) => !hired.includes(id) && !isResting(progress, id),
	);
}

/**
 * Who offers their company today in a city below: people of the Guild who are not on its board in the town, with
 * those of that board only while the Guild is too small to fill both. The town keeps the ones who bring the news.
 */
export function namesBelow(seed: number, progress: BoardProgress, floor: number): CompanionId[] {
	let { company, day, world } = progress;
	let posted = namesPosted(seed, progress);
	let absent = absentToday(progress);
	let random = createRandom(seed).derive(`company-${day}-${floor}`);
	let count = random.int(BOARD.least, BOARD.most);
	let others = othersBelow(progress);
	let free = guildOf(world.gods).filter(
		(id) => id !== absent && !isNewsBearer(id) && !posted.includes(id) && !others.includes(id),
	);
	let names = [...random.shuffle(free), ...random.shuffle(posted)]
		.filter((id) => !isResting(progress, id))
		.slice(0, count);
	return names.filter((id) => !company.hired.some(({ who }) => who === id));
}

/**
 * Where the companions keep some of the adventurers today, for the places of everybody else to agree: who
 * is hired, and who stays at the Guild for the board or to rest. Somebody hired today is in both. The one who
 * went before has a place of their own in the square.
 */
export function postedToday(
	seed: number,
	progress: BoardProgress,
): { guild: GuildmateId[]; away: GuildmateId[] } {
	let { company, day } = progress;
	let resting = company.resting.filter(({ until }) => day < until).map(({ who }) => who);
	return {
		away: [...company.hired.map(({ who }) => who).filter(isGuildmate), ...othersBelow(progress)],
		guild: [...new Set([...resting.filter(isGuildmate), ...namesPosted(seed, progress)])],
	};
}

/** Those who bring the news and are taken today by the board, a contract or a rest, so another one does it. */
export function newsTaken(seed: number, progress: BoardProgress): AdventurerId[] {
	let { away, guild } = postedToday(seed, progress);
	return ADVENTURERS.filter((id) => away.includes(id) || guild.includes(id));
}
