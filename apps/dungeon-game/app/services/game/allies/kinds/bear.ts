/**
 * The bear of nature: slow and with a lot of life, it goes in front, draws the foes to it and strikes hard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "../ally";

/** The numbers of the bear. */
export const BEAR: AllyData = {
	spell: "bear",
	damage: "blunt",
	isElemental: false,
	speed: 56,
	life: { from: 7.5, to: 7.8 },
	guards: { front: 1, rest: 1 },
	isFirm: true,
	draws: 0.5,
	reach: 30,
	arc: 1.2,
	presses: 46,
	windup: 0.65,
	strike: 0.25,
	rest: 1.25,
	ground: 38,
};
