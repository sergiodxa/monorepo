/**
 * The floor a king has taken: when one is, which, and how it is freed. Unlike an outbreak it has no end of its
 * own, so it waits through days and trips until its king falls. There is never more than one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { KingSpecies } from "../kings/kinds";

import { VISIT } from "../kings/balance";
import { isKing } from "../kings/kinds";
import { hasBoss, hasSafeZone, isCity, isThreshold } from "../world/strata";

import type { Account, EconomyProgress, Stirring } from "./state";

import { TAKING } from "./balance";

/** What a king that holds a floor is called there. */
export interface Taken extends Stirring {
	species: KingSpecies;
}

/** Whether something that stirs is a king on the floor it took. */
function isTaken(one: Stirring): one is Taken {
	return one.kind === "king" && isKing(one.species);
}

/** The king that has taken a floor, or null for a free one. */
export function takenOn({ stirrings }: EconomyProgress, floor: number): Taken | null {
	return stirrings.filter(isTaken).find((one) => one.floor === floor) ?? null;
}

/** Whether a king can take a floor: any of common rooms, which leaves out the ones with a place to rest. */
function canBeTaken(floor: number): boolean {
	return !isCity(floor) && !hasBoss(floor) && !isThreshold(floor) && !hasSafeZone(floor);
}

/**
 * The king that takes a floor today, or null on most days. It is one the character has already reached, where
 * nothing else stirs, and some days go by after the last one fell.
 */
export function takeToday(
	{ day, deepest, economy }: Account,
	{
		kingsAt,
		random,
		stirrings,
	}: {
		kingsAt: (floor: number) => ReadonlyArray<KingSpecies>;
		random: SeededRandom;
		stirrings: ReadonlyArray<Stirring>;
	},
): Taken | null {
	let isEarly = day < TAKING.first || day - economy.freed < TAKING.rests;
	if (isEarly || stirrings.some(isTaken) || !random.bool(TAKING.begins)) return null;
	let from = Math.max(VISIT.from, deepest - TAKING.above);
	let floors = Array.from({ length: Math.max(0, deepest - from + 1) }, (_, index) => from + index);
	let free = floors.filter((floor) => {
		let isQuiet = stirrings.every((one) => one.floor !== floor);
		return isQuiet && canBeTaken(floor) && kingsAt(floor).length > 0;
	});
	if (free.length === 0) return null;
	let floor = random.pick(free);
	let species = random.pick(kingsAt(floor));
	return {
		id: `king-${day}`,
		kind: "king",
		floor,
		species,
		since: day,
		isKnown: false,
		isPosted: false,
	};
}

/** Gives a floor back once its king falls, and notes the day, from which the next one waits. */
export function freeFloor(economy: EconomyProgress, floor: number, day: number): EconomyProgress {
	let over = takenOn(economy, floor);
	if (over === null) return economy;
	return {
		...economy,
		freed: day,
		stirrings: economy.stirrings.filter((one) => one !== over),
	};
}
