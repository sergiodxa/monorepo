/**
 * How strong the companions are, by the deepest floor the character has reached: about what a character of
 * that floor adds to a hit, so they are neither carried nor carry anybody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Progress } from "../types";

import { TOUGHER, toughnessAt } from "../foes/depth";

import { COMPANION } from "./balance";

/** The floor a companion is up to: the deepest one the character has reached. */
export function floorOfCompanions({ deepest }: Pick<Progress, "deepest">): number {
	return Math.max(1, deepest);
}

/** The power of a whole hit of a companion, as the sword's, whose first cut has 1. */
export function mightOfCompanions(progress: Pick<Progress, "deepest">): number {
	let floor = floorOfCompanions(progress);
	let grown = 1 + (Math.min(TOUGHER.from, floor) - 1) * COMPANION.grows;
	return grown * toughnessAt(floor);
}
