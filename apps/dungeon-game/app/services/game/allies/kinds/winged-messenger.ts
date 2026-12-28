/**
 * The winged messenger of the portals: it comes out beside one foe after another, strikes each before it can
 * turn around and is gone, so foes never get to fight it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the winged messenger. */
export const WINGED_MESSENGER: AllyData = {
	spell: "winged-messenger",
	damage: "pierce",
	isElemental: false,
	speed: 96,
	life: { from: 3.5, to: 4 },
	guards: { front: 1, rest: 1 },
	isFirm: false,
	draws: 1,
	reach: 28,
	arc: 0.8,
	presses: 80,
	windup: 0.32,
	strike: 0.16,
	rest: 1.5,
	stalks: { within: 150, behind: 18, power: 1.2, veils: 0.12, visits: { from: 3, to: 5 } },
};
