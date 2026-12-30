/**
 * The whole bestiary at once, for the cheat that fills it in: every kind with all it is, and the names of
 * the veterans, who never leave their floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Progress } from "../types";

import { SPECIES } from "../types";
import { veteranOn } from "../veterans/veterans";
import { DEPTHS } from "../world/balance";

import { meetSpecies } from "./state";

/**
 * Fills in the bestiary for good: a kind the game gains later joins when the playthrough is read again.
 * The dungeon has no end, so the veterans go as far below the deepest floor reached as the Abyss begins.
 */
export function fillBestiary(
	seed: number,
	progress: Pick<Progress, "bestiary" | "deepest" | "veterans" | "world">,
): void {
	let { bestiary, deepest, veterans } = progress;
	bestiary.isWhole = true;
	for (let species of SPECIES) meetSpecies(bestiary, species, null);
	let last = Math.max(deepest, DEPTHS.last) + DEPTHS.last;
	for (let floor = 1; floor <= last; floor++) {
		if (veterans.seen.includes(floor) || veteranOn(seed, progress, floor) === null) continue;
		veterans.seen.push(floor);
	}
}
