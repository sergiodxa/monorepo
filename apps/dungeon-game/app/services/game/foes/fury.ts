/**
 * How a boss that already fell fights once it is back: at half of its life it changes either to the way it
 * did the first time or to a fiercer one. Whoever knows its floor can tell which before anybody goes down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { AdventurerId } from "../economy/state";
import type { WorldProgress } from "../world/types";

import { inTurn } from "../economy/state";
import { DEPTHS } from "../world/balance";
import { bossRuleOf, isBossBack } from "../world/dungeon";

import type { GuardSpecies } from "./bosses";

import { BOSS_OF } from "./bosses";

/** How often a boss that is back is furious. */
const FURY = 0.5;

/** A boss that fell once and waits again. */
export interface Return {
	floor: number;
	species: GuardSpecies;
	isFurious: boolean;
}

/**
 * Whether the boss of a floor changes at half of its life to the way of fighting it keeps for later
 * meetings: never the first time, and then as the seed and the day it last fell say, so what is told of
 * it stays true until it falls again.
 */
export function isFuriousOn(seed: number, { bosses }: WorldProgress, floor: number): boolean {
	let fallen = bosses.find((one) => one.floor === floor);
	if (fallen === undefined) return false;
	return createRandom(seed).derive(`fury-${floor}-${fallen.day}`).bool(FURY);
}

/** The adventurer who follows the boss of a floor. They take turns, a stratum each. */
export function whoFollows(floor: number, away: ReadonlyArray<AdventurerId> = []): AdventurerId {
	return inTurn(Math.floor(floor / DEPTHS.stratum), away);
}

/** The deepest boss an adventurer knows to be back, or null while none of theirs is. */
export function returnKnownBy(
	adventurer: AdventurerId,
	seed: number,
	{ day, world }: { day: number; world: WorldProgress },
	away: ReadonlyArray<AdventurerId> = [],
): Return | null {
	let floors = world.bosses
		.map(({ floor }) => floor)
		.filter((floor) => whoFollows(floor, away) === adventurer && isBossBack(world, floor, day));
	if (floors.length === 0) return null;
	let floor = Math.max(...floors);
	return {
		floor,
		species: BOSS_OF[bossRuleOf(seed, floor, world)],
		isFurious: isFuriousOn(seed, world, floor),
	};
}
