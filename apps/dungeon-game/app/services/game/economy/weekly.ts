/**
 * The calendar of the wanderers: one stands on a floor on the last day of each week of the game, and is
 * told of the day before. It is kept with everything else that stirs, so a playthrough from before the
 * wanderers meets its first one when its next week ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { WandererSpecies } from "../foes/wanderers";

import { isWanderer, WANDERER_GROUPS } from "../foes/wanderers";
import { hasBoss, isCity, isThreshold } from "../world/strata";

import type { Account, EconomyProgress, Stirring } from "./state";

import { WANDERING } from "./balance";

/**
 * The wanderer of a week, counted from 1: each playthrough has its own order, which starts over at its end.
 * Those who joined the game later come after the others, so the first turns are the ones it always had.
 */
export function wandererOfWeek(seed: number, week: number): WandererSpecies {
	let turns = WANDERER_GROUPS.flatMap((group, index): WandererSpecies[] => {
		let label = index === 0 ? "wanderers" : `wanderers-${index + 1}`;
		return createRandom(seed).derive(label).shuffle<WandererSpecies>(group);
	});
	return turns[(week - 1) % turns.length]!;
}

/**
 * The floors a wanderer can stand on: near the deepest one reached, so the Guild never stops anyone on the
 * way, without a floor city, a boss or the end of the story, and quiet unless none of them is. The floor a
 * king has taken is never one.
 */
export function floorsFor(deepest: number, stirrings: ReadonlyArray<Stirring>): number[] {
	let from = Math.max(1, deepest - WANDERING.above);
	let near = Array.from({ length: deepest - from + 1 }, (_, index) => from + index).filter(
		(floor) => !isCity(floor) && !hasBoss(floor) && !isThreshold(floor),
	);
	let quiet = near.filter((floor) => stirrings.every((one) => one.floor !== floor));
	if (quiet.length > 0) return quiet;
	let taken = stirrings.filter(({ kind }) => kind === "king").map(({ floor }) => floor);
	return near.filter((floor) => !taken.includes(floor));
}

/**
 * Passes a day for the wanderers: the one whose day is over leaves, and on the day before the next one its
 * floor is decided. `since` is the only day it stands there. Nobody comes while no floor has been reached.
 */
export function wanderToday(
	{ day, deepest, economy }: Pick<Account, "day" | "deepest" | "economy">,
	seed: number,
): { stirrings: Stirring[]; begun: Stirring[] } {
	let stirrings = economy.stirrings.filter((one) => one.kind !== "wanderer" || one.since >= day);
	let since = day + 1;
	if (since % WANDERING.every !== 0 || deepest < 1) return { stirrings, begun: [] };
	let floors = floorsFor(deepest, stirrings);
	if (floors.length === 0) return { stirrings, begun: [] };
	let species = wandererOfWeek(seed, since / WANDERING.every);
	let floor = createRandom(seed).derive(`wanderer-${since}`).pick(floors);
	let id = `wanderer-${since}`;
	let one: Stirring = {
		id,
		kind: "wanderer",
		floor,
		species,
		since,
		isKnown: false,
		isPosted: false,
	};
	return { stirrings: [...stirrings, one], begun: [one] };
}

/** The wanderer somebody has told of or will: the one of tomorrow, or the one of today while it stands. */
export function wandererTold({ stirrings }: EconomyProgress): Stirring | null {
	return stirrings.find((one) => one.kind === "wanderer") ?? null;
}

/** The wanderer who stands on a floor today, or null. */
export function wandererOn(
	{ day, economy }: Pick<Account, "day" | "economy">,
	floor: number,
): WandererSpecies | null {
	let one = wandererTold(economy);
	if (one === null || one.floor !== floor || one.since !== day) return null;
	return isWanderer(one.species) ? one.species : null;
}

/** Takes a wanderer out of the calendar once it has fallen, wherever and whenever it does. */
export function defeatWanderer(
	economy: EconomyProgress,
	species: WandererSpecies,
): EconomyProgress {
	let stirrings = economy.stirrings.filter(
		(one) => one.kind !== "wanderer" || one.species !== species,
	);
	return { ...economy, stirrings };
}
