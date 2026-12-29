/**
 * Where a playthrough has each style of floors, for the tests of what a style lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NewStyleId } from "../services/game/world/types";

import { newWorld } from "../services/game/world/memory";
import { stratumOf } from "../services/game/world/strata";

/** The first floor a seed dresses in a style; every seed has all of them on its first ninety. */
export function floorWearing(style: NewStyleId, seed: number): number {
	let world = newWorld({ seed, run: "a" });
	for (let floor = 1; floor <= 90; floor++)
		if (stratumOf(seed, floor, world).style === style) return floor;
	throw new Error(`Seed ${seed} has no floor of ${style}`);
}
