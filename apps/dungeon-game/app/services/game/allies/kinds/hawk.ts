/**
 * The hawk of nature: it stays in the air, out of reach, dives on whoever it chose, and finds the foes that
 * hide around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the hawk. */
export const HAWK: AllyData = {
	spell: "hawk",
	damage: "pierce",
	isElemental: false,
	speed: 92,
	life: { from: 1.7, to: 1.9 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1.7,
	reach: 54,
	arc: 0,
	presses: 64,
	windup: 0.5,
	strike: 0.24,
	rest: 0.95,
	leap: { speed: 235, radius: 13 },
	flies: true,
	finds: 110,
};
